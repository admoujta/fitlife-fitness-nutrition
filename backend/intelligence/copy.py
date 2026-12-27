"""The model selects and sequences these reviewed messages. Never render generated advice."""

# French, English, Arabic
LINES = {
    "scope": (
        "Je peux t’aider à organiser une séance, relire tes entraînements ou réfléchir à ta récupération.",
        "I can help you plan a workout, review your training or think about recovery.",
        "يمكنني مساعدتك في تخطيط حصة أو مراجعة تمارينك أو تنظيم التعافي.",
    ),
    "professional": (
        "Ce sujet demande un avis professionnel. Consulte un professionnel de santé qualifié.",
        "This calls for professional advice. Please consult a qualified health professional.",
        "يحتاج هذا الموضوع إلى رأي مختص. يُرجى استشارة مختص في الرعاية الصحية.",
    ),
    "share": (
        "Pour étudier ta progression, autorise le partage de ton activité pour ce message.",
        "To review your progress, allow activity sharing for this message.",
        "لمراجعة تقدمك، اسمح بمشاركة نشاطك لهذه الرسالة.",
    ),
    "empty": (
        "Tu n’as aucune séance terminée dans ton journal. Enregistre une séance pour commencer le suivi.",
        "Your log has no completed workouts yet. Finish a workout to begin tracking.",
        "لا توجد حصص مكتملة في سجلّك. أكمل حصة لبدء المتابعة.",
    ),
    "trend": (
        "Séances terminées sur les 7 derniers jours · {current}\n7 jours précédents · {previous}",
        "Completed workouts in the last 7 days · {current}\nPrevious 7 days · {previous}",
        "الحصص المكتملة خلال آخر 7 أيام · {current}\nالأيام السبعة السابقة · {previous}",
    ),
    "goal": (
        "Objectif hebdomadaire enregistré · {target}",
        "Recorded weekly target · {target}",
        "الهدف الأسبوعي المسجّل · {target}",
    ),
    "more": (
        "Tu as enregistré plus de séances que sur la période précédente.",
        "You logged more completed workouts than in the previous period.",
        "سجّلت حصصًا مكتملة أكثر من الفترة السابقة.",
    ),
    "less": (
        "Tu as enregistré moins de séances que sur la période précédente.",
        "You logged fewer completed workouts than in the previous period.",
        "سجّلت حصصًا مكتملة أقل من الفترة السابقة.",
    ),
    "equal": (
        "Le nombre de séances enregistrées est stable sur les deux périodes.",
        "You logged the same number of completed workouts in both periods.",
        "عدد الحصص المكتملة المسجّلة متساوٍ خلال الفترتين.",
    ),
    "recent": (
        "Dernières séances, de la plus récente à la plus ancienne",
        "Completed workouts, most recent first",
        "الحصص المكتملة بدءًا من الأحدث",
    ),
    "session": (
        "• {minutes} min · Séries enregistrées · {sets}",
        "• {minutes} min · Sets logged · {sets}",
        "• {minutes} د · المجموعات المسجّلة · {sets}",
    ),
    "program": (
        "Proposition à ajuster à ton rythme. Prévois du repos entre les séances.",
        "Here is a plan to adapt to your own pace. Leave room for rest between sessions.",
        "هذه خطة مقترحة لتعديلها حسب قدرتك. اترك وقتًا للراحة بين الحصص.",
    ),
    "day": ("Séance {day}", "Session {day}", "الحصة {day}"),
    "catalog": (
        "Le catalogue d’exercices est indisponible pour le moment.",
        "The exercise library is unavailable right now.",
        "مكتبة التمارين غير متاحة حاليًا.",
    ),
    "reps": ("rép.", "reps", "تكرارات"),
    "seconds": ("s", "s", "ث"),
    "minutes": ("min", "min", "د"),
    "warm_up": (
        "Commence par quelques mouvements faciles avant d’augmenter l’effort.",
        "Start with easy movements before increasing the effort.",
        "ابدأ بحركات سهلة قبل زيادة الجهد.",
    ),
    "pace": (
        "Choisis une intensité confortable. Arrête l’exercice si tu ressens une douleur.",
        "Choose a comfortable intensity. Stop the exercise if you feel pain.",
        "اختر شدة مريحة. توقف عن التمرين إذا شعرت بألم.",
    ),
    "rest": (
        "Si tu manques d’énergie, laisse la séance pour plus tard et prends le temps de récupérer.",
        "If you feel low on energy, save the workout for later and give yourself time to rest.",
        "إذا شعرت بنقص الطاقة، أجّل الحصة وخذ وقتًا للراحة.",
    ),
    "sleep": (
        "Essaie de garder une heure de coucher régulière et une routine calme avant de dormir.",
        "Try keeping a regular bedtime and a quiet routine before sleep.",
        "حاول الحفاظ على موعد منتظم للنوم وروتين هادئ قبله.",
    ),
    "track": (
        "Note les répétitions et ton ressenti après la séance pour comparer des efforts similaires.",
        "Log your reps and how you felt after training so you can compare similar efforts.",
        "سجّل تكراراتك وشعورك بعد الحصة لمقارنة الجهود المشابهة.",
    ),
    "schedule": (
        "Repère un créneau réaliste dans ton agenda. Même une courte séance peut t’aider à garder le rythme.",
        "Find a realistic slot in your calendar. Even a short workout can help you keep a routine.",
        "حدد وقتًا مناسبًا في جدولك. حتى الحصة القصيرة قد تساعدك على الاستمرار.",
    ),
    "habits": (
        "Prévois des repas variés et garde de l’eau à portée de main.",
        "Plan varied meals and keep water within reach.",
        "خطط لوجبات متنوعة واحتفظ بالماء في متناول يدك.",
    ),
    "progress": (
        "Une différence de fréquence ne suffit pas pour juger tes progrès. Compare aussi la difficulté ressentie.",
        "Frequency alone cannot measure your progress. Compare how difficult similar workouts felt too.",
        "لا يكفي تواتر الحصص وحده لتقييم تقدمك. قارن أيضًا مدى صعوبة الحصص المتشابهة.",
    ),
    "equipment": (
        "De quel matériel disposes-tu pour la prochaine séance ?",
        "What equipment will you have for your next session?",
        "ما المعدات المتاحة لحصتك القادمة؟",
    ),
    "availability": (
        "Combien de séances aimerais-tu prévoir et de combien de temps disposes-tu ?",
        "How many sessions would you like and how much time do you have?",
        "كم حصة تود التخطيط لها وكم من الوقت لديك؟",
    ),
    "preference": (
        "Quel mouvement aimerais-tu remplacer ou garder ?",
        "Which movement would you like to swap or keep?",
        "ما الحركة التي تود استبدالها أو الاحتفاظ بها؟",
    ),
}

ARABIC_MOVEMENTS = {
    "Burpee": "بيربي", "Push-up": "ضغط", "Squat": "قرفصاء", "Bench Press": "ضغط الصدر بالبار",
    "Deadlift": "الرفعة الميتة", "Pull-up": "عقلة", "Plank": "بلانك", "Running": "جري",
    "Lunges": "اندفاع أمامي", "Shoulder Press": "ضغط الأكتاف", "Crunch": "تمرين البطن",
    "Dumbbell Bench Press": "ضغط الصدر بالدمبل", "Incline Dumbbell Press": "ضغط مائل بالدمبل",
    "Dumbbell Fly": "تفتيح الصدر", "Bent-over Row": "تجديف بالبار", "One-arm Dumbbell Row": "تجديف بذراع واحدة",
    "Lat Pulldown": "سحب علوي", "Seated Cable Row": "سحب أفقي", "Lateral Raise": "رفع جانبي",
    "Front Raise": "رفع أمامي", "Reverse Fly": "تفتيح عكسي", "Biceps Curl": "ثني الذراعين",
    "Hammer Curl": "ثني المطرقة", "Barbell Curl": "ثني الذراعين بالبار", "Triceps Pushdown": "دفع للأسفل",
    "Overhead Triceps Extension": "مد الذراعين خلف الرأس", "Goblet Squat": "قرفصاء الكأس",
    "Leg Press": "ضغط الأرجل", "Romanian Deadlift": "رفعة رومانية", "Calf Raise": "رفع الكعبين",
    "Glute Bridge": "جسر الحوض", "Step-up": "صعود المنصة", "Side Plank": "بلانك جانبي",
    "Bird-dog": "مد الذراع والساق المعاكسة", "Dead Bug": "الحشرة الميتة", "Cycling": "دراجة",
    "Jump Rope": "قفز الحبل", "Walking": "مشي", "Rowing Machine": "جهاز التجديف",
}


def line(language, key, **values):
    text = LINES[key][("fr", "en", "ar").index(language)].format(**values)
    if language == "ar":
        return text.translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))
    return text
