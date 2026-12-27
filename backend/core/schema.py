"""Small reusable OpenAPI contracts for responses computed without a model."""
from drf_spectacular.utils import OpenApiParameter, PolymorphicProxySerializer


def record(**fields):
    properties = {
        key: {"type": "array", "items": {}} if kind == "array" else {"type": kind}
        for key, kind in fields.items()
    }
    return {"type": "object", "properties": properties}


def variants(name, *choices):
    return PolymorphicProxySerializer(component_name=name, serializers=list(choices),
                                      resource_type_field_name=None)


days = OpenApiParameter("days", int, enum=[7, 30, 90])
end = OpenApiParameter("end", {"type": "string", "format": "date"})
before = OpenApiParameter("before", int)
day = OpenApiParameter("date", {"type": "string", "format": "date"})
