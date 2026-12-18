from django.core.management.base import BaseCommand

from workouts.models import Exercise


EXERCISES = [
    ("Push-up", "Lower your chest toward the floor, then press back up.", "Chest", "Bodyweight"),
    ("Squat", "Bend your hips and knees, then stand tall.", "Legs", "Bodyweight"),
    ("Bench Press", "Press a barbell away from your chest while lying on a bench.", "Chest", "Barbell"),
    ("Deadlift", "Lift the bar from the floor by extending your hips and knees.", "Back", "Barbell"),
    ("Pull-up", "Pull your body up until your chin clears the bar.", "Back", "Pull-up bar"),
    ("Plank", "Hold a straight body position supported by your forearms.", "Core", "Bodyweight"),
    ("Running", "Run at a steady or interval pace.", "Cardio", "None"),
    ("Lunges", "Step forward and lower your hips until both knees are bent.", "Legs", "Bodyweight"),
    ("Shoulder Press", "Press weights overhead from shoulder level.", "Shoulders", "Dumbbells"),
    ("Crunch", "Curl your shoulders toward your hips while lying on your back.", "Core", "Bodyweight"),
]


class Command(BaseCommand):
    help = "Create the initial exercise catalogue without changing existing entries."

    def handle(self, *args, **options):
        created = 0
        for name, description, muscle_group, equipment in EXERCISES:
            _, was_created = Exercise.objects.get_or_create(
                name=name,
                defaults={"description": description, "muscle_group": muscle_group, "equipment": equipment},
            )
            created += was_created
        self.stdout.write(self.style.SUCCESS(f"Created {created} exercises; existing entries were preserved."))
