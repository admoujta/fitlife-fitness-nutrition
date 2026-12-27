from django.core.management.base import BaseCommand
from django.db import transaction

from workouts.guides import GUIDES
from workouts.models import Exercise, ExerciseGuide


# Standard movements; original French descriptions. The reference catalogue
# and source links are documented in docs/api.md.
EXERCISES = [
    ("Burpee", "Burpee", "Passe de la position debout à la planche, ramène les pieds et redresse-toi.", "Full Body", "Bodyweight"),
    ("Push-up", "Pompes", "Descends le buste en restant gainé, puis repousse le sol.", "Chest", "Bodyweight"),
    ("Squat", "Squat", "Fléchis les hanches et les genoux, puis redresse-toi en gardant le contrôle.", "Legs", "Bodyweight"),
    ("Bench Press", "Développé couché", "Sur un banc, pousse la barre puis redescends-la de façon contrôlée.", "Chest", "Barbell"),
    ("Deadlift", "Soulevé de terre", "Soulève la barre par une extension coordonnée des hanches et des genoux.", "Back", "Barbell"),
    ("Pull-up", "Tractions", "Tire le corps vers la barre et redescends lentement.", "Back", "Pull-up bar"),
    ("Plank", "Gainage planche", "Maintiens le tronc aligné en appui sur les avant-bras.", "Core", "Bodyweight"),
    ("Running", "Course à pied", "Enregistre une durée de course à ton rythme.", "Cardio", "None"),
    ("Lunges", "Fentes avant", "Avance un pied, fléchis les jambes et reviens à la position de départ.", "Legs", "Bodyweight"),
    ("Shoulder Press", "Développé épaules", "Pousse les haltères au-dessus des épaules puis redescends.", "Shoulders", "Dumbbells"),
    ("Crunch", "Crunch abdominal", "Décolle doucement les épaules du sol en contractant les abdominaux.", "Core", "Bodyweight"),
    ("Dumbbell Bench Press", "Développé couché haltères", "Allongé sur un banc, pousse les haltères vers le haut.", "Chest", "Dumbbells"),
    ("Incline Dumbbell Press", "Développé incliné haltères", "Sur un banc incliné, pousse les haltères au-dessus de la poitrine.", "Chest", "Dumbbells"),
    ("Dumbbell Fly", "Écarté haltères", "Sur un banc, rapproche les bras avec les coudes légèrement fléchis.", "Chest", "Dumbbells"),
    ("Bent-over Row", "Rowing barre", "Buste incliné, tire la barre vers le tronc puis contrôle la descente.", "Back", "Barbell"),
    ("One-arm Dumbbell Row", "Rowing unilatéral", "Avec un appui stable, tire un haltère vers la hanche.", "Back", "Dumbbells"),
    ("Lat Pulldown", "Tirage vertical", "Tire la poignée de la poulie vers le haut de la poitrine.", "Back", "Cable"),
    ("Seated Cable Row", "Tirage horizontal", "Assis face à la poulie, ramène la poignée vers le tronc.", "Back", "Cable"),
    ("Lateral Raise", "Élévations latérales", "Écarte les haltères sur les côtés avec une amplitude maîtrisée.", "Shoulders", "Dumbbells"),
    ("Front Raise", "Élévations frontales", "Monte les haltères devant toi puis abaisse-les lentement.", "Shoulders", "Dumbbells"),
    ("Reverse Fly", "Oiseau haltères", "Buste incliné, écarte les bras avec un léger angle aux coudes.", "Shoulders", "Dumbbells"),
    ("Biceps Curl", "Curl biceps", "Fléchis les coudes en gardant les bras proches du tronc.", "Biceps", "Dumbbells"),
    ("Hammer Curl", "Curl marteau", "Fléchis les coudes en gardant les paumes face à face.", "Biceps", "Dumbbells"),
    ("Barbell Curl", "Curl barre", "Ramène la barre vers les épaules sans balancer le buste.", "Biceps", "Barbell"),
    ("Triceps Pushdown", "Extension triceps poulie", "Étends les coudes vers le bas en gardant les bras près du corps.", "Triceps", "Cable"),
    ("Overhead Triceps Extension", "Extension triceps au-dessus de la tête", "Étends les coudes avec un haltère tenu au-dessus de la tête.", "Triceps", "Dumbbells"),
    ("Goblet Squat", "Squat gobelet", "Tiens un haltère devant la poitrine et réalise un squat contrôlé.", "Legs", "Dumbbells"),
    ("Leg Press", "Presse à cuisses", "Pousse la plateforme avec les jambes puis contrôle le retour.", "Legs", "Machine"),
    ("Romanian Deadlift", "Soulevé de terre roumain", "Recule les hanches en gardant la charge proche du corps.", "Legs", "Barbell"),
    ("Calf Raise", "Extensions de mollets", "Monte sur la pointe des pieds puis redescends lentement.", "Legs", "Bodyweight"),
    ("Glute Bridge", "Pont fessier", "Allongé, pousse les hanches vers le haut puis contrôle la descente.", "Legs", "Bodyweight"),
    ("Step-up", "Montée sur banc", "Monte sur un support stable puis redescends avec contrôle.", "Legs", "Bodyweight"),
    ("Side Plank", "Gainage latéral", "Maintiens le corps aligné sur un appui latéral.", "Core", "Bodyweight"),
    ("Bird-dog", "Bird-dog", "À quatre pattes, tends un bras et la jambe opposée puis alterne.", "Core", "Bodyweight"),
    ("Dead Bug", "Dead bug", "Allongé sur le dos, tends progressivement un bras et la jambe opposée.", "Core", "Bodyweight"),
    ("Cycling", "Vélo", "Enregistre la durée de pédalage.", "Cardio", "Machine"),
    ("Jump Rope", "Corde à sauter", "Alterne des sauts légers au passage de la corde.", "Cardio", "Jump rope"),
    ("Walking", "Marche", "Enregistre le temps passé à marcher.", "Cardio", "None"),
    ("Rowing Machine", "Rameur", "Coordonne la poussée des jambes et le tirage de la poignée.", "Cardio", "Machine"),
]


class Command(BaseCommand):
    help = "Create the exercise reference catalogue and fill missing French labels."

    @transaction.atomic
    def handle(self, *args, **options):
        created = 0
        for name, french, description, muscle_group, equipment in EXERCISES:
            exercise, new = Exercise.objects.get_or_create(
                name=name, defaults={"display_name_fr": french, "description": description,
                    "description_fr": description, "muscle_group": muscle_group, "equipment": equipment},
            )
            created += new
            ExerciseGuide.objects.get_or_create(exercise=exercise, defaults=GUIDES[name])
            Exercise.objects.filter(pk=exercise.pk, display_name_fr="").update(display_name_fr=french)
            Exercise.objects.filter(pk=exercise.pk, description_fr="").update(description_fr=description)
        self.stdout.write(self.style.SUCCESS(f"Created {created} exercises from {len(EXERCISES)} reference movements."))
