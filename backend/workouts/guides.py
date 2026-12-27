"""Editorial hints for the 39 built-in exercises, keyed by stable catalogue name."""

from .models import ExerciseGuide

EASY = ExerciseGuide.Level.BEGINNER
MEDIUM = ExerciseGuide.Level.INTERMEDIATE
HARD = ExerciseGuide.Level.ADVANCED


def guide(level, mistake, *secondary, motion=""):
    return dict(difficulty=level, mistake_fr=mistake, secondary_groups=list(secondary), motion=motion)


GUIDES = {
    "Burpee": guide(MEDIUM, "Laisser les hanches tomber en planche."),
    "Push-up": guide(EASY, "Laisser le bassin descendre avant le buste.", "Triceps", "Shoulders", "Core"),
    "Squat": guide(EASY, "Décoller les talons ou laisser les genoux rentrer.", "Core"),
    "Bench Press": guide(MEDIUM, "Faire rebondir la barre sur la poitrine.", "Triceps", "Shoulders"),
    "Deadlift": guide(HARD, "Éloigner la barre des jambes en montant.", "Legs", "Core"),
    "Pull-up": guide(HARD, "Prendre de l’élan avec les jambes.", "Biceps"),
    "Plank": guide(EASY, "Laisser les hanches tomber en planche.", "Shoulders"),
    "Running": guide(EASY, "Allonger la foulée en posant le pied loin devant soi.", "Legs"),
    "Lunges": guide(MEDIUM, "Laisser le genou avant rentrer vers l’intérieur.", "Core"),
    "Shoulder Press": guide(MEDIUM, "Cambrer le bas du dos pour soulever la charge.", "Triceps"),
    "Crunch": guide(EASY, "Tirer sur la nuque avec les mains."),
    "Dumbbell Bench Press": guide(MEDIUM, "Descendre les haltères sans contrôle.", "Triceps", "Shoulders"),
    "Incline Dumbbell Press": guide(MEDIUM, "Descendre les haltères sans contrôle.", "Triceps", "Shoulders"),
    "Dumbbell Fly": guide(MEDIUM, "Verrouiller les coudes ou forcer l’amplitude.", "Shoulders"),
    "Bent-over Row": guide(MEDIUM, "Redresser le buste pour prendre de l’élan.", "Biceps", "Core"),
    "One-arm Dumbbell Row": guide(EASY, "Tourner le torse pour finir le tirage.", "Biceps"),
    "Lat Pulldown": guide(EASY, "Tirer la barre derrière la nuque.", "Biceps"),
    "Seated Cable Row": guide(EASY, "Basculer le buste en arrière à chaque tirage.", "Biceps"),
    "Lateral Raise": guide(EASY, "Hausser les épaules pour monter les poids.", motion="lateral_raise"),
    "Front Raise": guide(EASY, "Balancer le buste pour monter les haltères.", motion="front_raise"),
    "Reverse Fly": guide(MEDIUM, "Redresser le buste pour prendre de l’élan.", "Back"),
    "Biceps Curl": guide(EASY, "Avancer les coudes à chaque répétition.", motion="curl"),
    "Hammer Curl": guide(EASY, "Balancer le buste pour monter les haltères.", motion="curl"),
    "Barbell Curl": guide(EASY, "Avancer les coudes à chaque répétition."),
    "Triceps Pushdown": guide(EASY, "Écarter les coudes pendant l’extension."),
    "Overhead Triceps Extension": guide(MEDIUM, "Cambrer le bas du dos pour soulever la charge."),
    "Goblet Squat": guide(EASY, "Décoller les talons ou laisser les genoux rentrer.", "Core"),
    "Leg Press": guide(EASY, "Décoller le bassin du dossier."),
    "Romanian Deadlift": guide(MEDIUM, "Éloigner la barre des jambes en montant.", "Back", "Core"),
    "Calf Raise": guide(EASY, "Rebondir en bas du mouvement."),
    "Glute Bridge": guide(EASY, "Cambrer le dos au lieu de tendre les hanches.", "Core"),
    "Step-up": guide(EASY, "Prendre de l’élan avec le pied resté au sol."),
    "Side Plank": guide(MEDIUM, "Laisser le bassin descendre ou pivoter.", "Shoulders"),
    "Bird-dog": guide(EASY, "Ouvrir la hanche sur le côté en levant la jambe.", "Back"),
    "Dead Bug": guide(EASY, "Creuser le bas du dos en tendant la jambe."),
    "Cycling": guide(EASY, "Se crisper sur le guidon.", "Legs"),
    "Jump Rope": guide(MEDIUM, "Faire de grands sauts à chaque tour.", "Legs"),
    "Walking": guide(EASY, "Se pencher en avant en regardant ses pieds.", "Legs"),
    "Rowing Machine": guide(MEDIUM, "Tirer avec les bras avant la poussée des jambes.", "Legs", "Back", "Biceps"),
}
