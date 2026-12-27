import os

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import connection, transaction

from rest_framework import serializers

from .models import UserProfile


User = get_user_model()


class AccountFields:
    def to_internal_value(self, data):
        if isinstance(data, dict):
            if not data:
                raise serializers.ValidationError({"detail": "Renseigne au moins un champ."})
            unknown = data.keys() - self.fields.keys()
            if unknown:
                raise serializers.ValidationError({key: "Champ non autorisé." for key in unknown})
        return super().to_internal_value(data)

    def validate_email(self, value):
        value = value.strip().lower()
        others = User.objects.filter(email__iexact=value)
        if self.instance:
            others = others.exclude(pk=self.instance.user_id)
        if others.exists():
            raise serializers.ValidationError("Cette adresse e-mail est déjà utilisée.")
        return value


def lock_identity(field, value):
    # Django's built-in User does not enforce case-insensitive uniqueness.
    # Serialize the final check across registration and profile updates.
    with connection.cursor() as cursor:
        cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s), hashtext(lower(%s)))", [field, value])


class RegisterSerializer(AccountFields, serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=254)
    first_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True,
    )
    last_name = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True,
    )
    password = serializers.CharField(write_only=True, trim_whitespace=False, max_length=4096)
    password_confirm = serializers.CharField(write_only=True, trim_whitespace=False, max_length=4096)

    def validate_username(self, value):
        value = User.normalize_username(value.strip())
        try:
            User._meta.get_field("username").clean(value, None)
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages) from error
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Ce nom d’utilisateur est déjà pris.")
        return value

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Les mots de passe sont différents."})
        candidate = User(**{k: v for k, v in attrs.items() if k not in ("password", "password_confirm")})
        try:
            validate_password(attrs["password"], user=candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": error.messages}) from error
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop("password_confirm")
        password = validated_data.pop("password")

        lock_identity("username", validated_data["username"])
        lock_identity("email", validated_data["email"])
        for field in ("username", "email"):
            try:
                getattr(self, f"validate_{field}")(validated_data[field])
            except serializers.ValidationError as error:
                raise serializers.ValidationError({field: error.detail}) from error

        user = User.objects.create_user(
            password=password,
            **validated_data,
        )

        UserProfile.objects.create(user=user)

        if (
            os.getenv("FITLIFE_AI_AUTO_ENABLE") == "yes"
            and os.getenv("FITLIFE_AI_PROVIDER") == "private_mac"
            and user.is_active
        ):
            group, _ = Group.objects.get_or_create(
                name="fitlife-private-mac"
            )
            user.groups.add(group)

        return user


class ProfileSerializer(AccountFields, serializers.ModelSerializer):

    first_name = serializers.CharField(
        source="user.first_name",
        max_length=150,
        required=False,
        allow_blank=True,
    )

    last_name = serializers.CharField(
        source="user.last_name",
        max_length=150,
        required=False,
        allow_blank=True,
    )

    email = serializers.EmailField(
        source="user.email",
        max_length=254,
        required=False,
    )

    class Meta:
        model = UserProfile
        fields = [
            "first_name",
            "last_name",
            "email",
            "fitness_goal",
            "activity_level",
        ]

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", {})

        if "email" in user_data:
            lock_identity("email", user_data["email"])
            try:
                self.validate_email(user_data["email"])
            except serializers.ValidationError as error:
                raise serializers.ValidationError({"email": error.detail}) from error

        for attr, value in user_data.items():
            setattr(instance.user, attr, value)

        if user_data:
            instance.user.save(update_fields=list(user_data))

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()

        return instance
