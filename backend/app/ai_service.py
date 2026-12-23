"""AI service integrating Google Gemini / OpenAI APIs with a clearly labelled Demo Mode."""

from __future__ import annotations

import json
import random
import re
from typing import Any

import httpx

from .config import settings
from .nlp_utils import build_short_notes, detect_topic, extract_keywords

DEMO_NOTICE_NO_KEY = (
    "Demo Mode active: No live AI API key (GEMINI_API_KEY or OPENAI_API_KEY) is configured "
    "in backend/.env. This response was generated locally by LearnPlay's Python NLP demo engine, "
    "not a live LLM. Add an API key to enable real-time AI answers for any topic."
)

# Curated bilingual knowledge base strictly for clearly labelled offline Demo Mode.
DEMO_CONCEPTS: list[dict[str, Any]] = [
    {
        "triggers": {"photosynthesis", "chlorophyll", "plant", "ஒளிச்சேர்க்கை"},
        "topic": "Biology",
        "en": {
            "explanation": (
                "Photosynthesis is the process plants use to make their own food using sunlight. "
                "Inside green leaves, a pigment called chlorophyll absorbs sunlight energy. "
                "The plant combines water taken up by the roots with carbon dioxide from the air "
                "to produce glucose (food/energy) and releases fresh oxygen back into the atmosphere."
            ),
            "examples": [
                "A mango tree in your yard uses sunlight every morning to grow leaves and sweet fruit.",
                "Indoor plants near a sunny window stay greener because they capture more light for photosynthesis.",
                "Aquatic plants inside a fish tank release tiny oxygen bubbles under aquarium light.",
            ],
            "short_notes": [
                "Formula: 6CO2 + 6H2O + Sunlight → C6H12O6 (Glucose) + 6O2",
                "Occurs mainly inside chloroplasts in green leaves.",
                "Chlorophyll is the green pigment that traps light energy.",
                "Produces glucose for plant growth and oxygen for living beings.",
            ],
        },
        "ta": {
            "explanation": (
                "ஒளிச்சேர்க்கை (Photosynthesis) என்பது தாவரங்கள் சூரிய ஒளியைப் பயன்படுத்தித் "
                "தங்களுக்குத் தேவையான உணவைத் தாங்களே தயாரித்துக் கொள்ளும் செயல்முறையாகும். "
                "பச்சை இலைகளில் உள்ள பச்சையம் (Chlorophyll) சூரிய ஒளியை உறிஞ்சுகிறது. "
                "வேர்கள் உறிஞ்சும் நீரும், காற்றில் உள்ள கார்பன் டை ஆக்சைடும் சேர்ந்து "
                "குளுக்கோஸ் (உணவு) மற்றும் ஆக்ஸிஜனை உருவாக்குகின்றன."
            ),
            "examples": [
                "வீட்டுத் தோட்டத்தில் உள்ள மாமரம் சூரிய ஒளியைப் பயன்படுத்தி வளர்ந்து பழங்களைத் தருகிறது.",
                "ஜன்னல் அருகே வெயில் படும் இடத்தில் வைக்கப்படும் செடிகள் நன்றாகப் பசுமையாக வளர்கின்றன.",
                "மீன் தொட்டியில் உள்ள நீர்வாழ் தாவரங்கள் வெளிச்சம் படும்போது ஆக்ஸிஜன் குமிழ்களை வெளியிடுகின்றன.",
            ],
            "short_notes": [
                "சமன்பாடு: நீர் + கார்பன் டை ஆக்சைடு + சூரிய ஒளி → குளுக்கோஸ் + ஆக்ஸிஜன்.",
                "இது முக்கியமாக இலைகளில் உள்ள குளோரோபிளாஸ்ட்களில் நடைபெறுகிறது.",
                "பச்சையம் (Chlorophyll) சூரிய ஒளியை ஈர்க்கும் பச்சை நிறமி ஆகும்.",
                "இதனால் தாவரங்களுக்கு உணவும், நமக்குச் சுவாசிக்க ஆக்ஸிஜனும் கிடைக்கின்றன.",
            ],
        },
    },
    {
        "triggers": {"gravity", "gravitation", "newton", "force", "motion", "ஈர்ப்பு", "நியூட்டன்"},
        "topic": "Physics",
        "en": {
            "explanation": (
                "Gravity is an invisible pulling force between any two objects that have mass. "
                "Because Earth is huge, its gravity pulls everything toward its center—keeping us, "
                "water, and air on the surface. Newton's Laws explain how forces like gravity change "
                "the speed or direction of objects in motion."
            ),
            "examples": [
                "When you drop a cricket ball, Earth's gravity pulls it straight down to the ground.",
                "The Moon keeps orbiting Earth instead of flying away because of gravitational attraction.",
                "A bicycle slows down when you stop pedaling due to friction, another everyday force.",
            ],
            "short_notes": [
                "Gravity always pulls objects with mass toward each other.",
                "On Earth, acceleration due to gravity (g) is about 9.8 m/s².",
                "Newton's 1st Law: Objects stay at rest or keep moving unless acted on by a force.",
                "Newton's 2nd Law: Force = Mass × Acceleration (F = ma).",
            ],
        },
        "ta": {
            "explanation": (
                "புவியீர்ப்பு விசை (Gravity) என்பது நிறை கொண்ட எந்த இரு பொருட்களையும் "
                "ஒன்றை நோக்கி ஒன்று இழுக்கும் கண்ணுக்குத் தெரியாத விசையாகும். "
                "பூமி மிகவும் பெரியதாக இருப்பதால், நம்மையும் நீரையும் காற்றையும் தன் மையத்தை "
                "நோக்கி ஈர்த்துப் பிடித்து வைத்திருக்கிறது. விசைகள் பொருட்களின் இயக்கத்தை "
                "எவ்வாறு மாற்றுகின்றன என்பதை நியூட்டனின் விதிகள் விளக்குகின்றன."
            ),
            "examples": [
                "நீங்கள் ஒரு கிரிக்கெட் பந்தை மேலே எறிந்தால், புவியீர்ப்பு விசையால் அது மீண்டும் கீழே விழுகிறது.",
                "பூமியின் ஈர்ப்பு விசையாலேயே நிலவு விண்வெளியில் சிதறாமல் பூமியைச் சுற்றி வருகிறது.",
                "மிதிவண்டியை ஓட்டும்போது பெடலை நிறுத்தினால், உராய்வு விசையால் வண்டி மெதுவாக நிற்கிறது.",
            ],
            "short_notes": [
                "நிறை கொண்ட அனைத்துப் பொருட்களுக்கும் இடையே ஈர்ப்பு விசை செயல்படும்.",
                "பூமியில் புவியீர்ப்பு முடுக்கம் (g) சுமார் 9.8 மீ/வி² ஆகும்.",
                "நியூட்டனின் 1-ஆம் விதி: புறவிசை செயல்படாவிட்டால் பொருள் தன் நிலையை மாற்றாது.",
                "நியூட்டனின் 2-ஆம் விதி: விசை = நிறை × முடுக்கம் (F = ma).",
            ],
        },
    },
    {
        "triggers": {"ohm", "electricity", "voltage", "current", "resistance", "circuit", "மின்சாரம்"},
        "topic": "Physics",
        "en": {
            "explanation": (
                "Ohm's Law connects three key parts of an electric circuit: Voltage (V), "
                "Current (I), and Resistance (R). Think of electricity like water flowing in a pipe: "
                "voltage is the water pressure pushing it, current is the flow rate, and resistance "
                "is how narrow the pipe is. Higher voltage pushes more current, while higher resistance slows it down."
            ),
            "examples": [
                "A phone charger uses a specific voltage so the right current safely charges your battery.",
                "A thin heater coil has high resistance, turning electrical energy into heat to boil water.",
                "Adding a resistor in an LED circuit protects the tiny bulb from burning out.",
            ],
            "short_notes": [
                "Formula: V = I × R (Voltage = Current × Resistance).",
                "Units: Voltage in Volts (V), Current in Amperes (A), Resistance in Ohms (Ω).",
                "Increasing resistance reduces current when voltage stays constant.",
                "Rearranged forms: I = V / R and R = V / I.",
            ],
        },
        "ta": {
            "explanation": (
                "ஓம் விதி (Ohm's Law) மின்சுற்றின் மூன்று முக்கியப் பண்புகளான மின்னழுத்தம் (V), "
                "மின்னோட்டம் (I), மற்றும் மின்தடை (R) ஆகியவற்றை இணைக்கிறது. "
                "இதை ஒரு குழாயில் செல்லும் தண்ணீருடன் ஒப்பிடலாம்: மின்னழுத்தம் என்பது அழுத்தம், "
                "மின்னோட்டம் என்பது நீரின் ஓட்டம், மின்தடை என்பது குழாயின் குறுகலான பகுதி."
            ),
            "examples": [
                "மொபைல் சார்ஜர் சரியான மின்னழுத்தத்தைக் கொடுத்து பேட்டரியைப் பாதுகாப்பாக சார்ஜ் செய்கிறது.",
                "நீர் சூடேற்றும் காயில் அதிக மின்தடையைக் கொண்டிருப்பதால் மின்சாரம் வெப்பமாக மாறுகிறது.",
                "LED விளக்குடன் மின்தடை (Resistor) இணைத்தால் அது அதிக மின்னோட்டத்தால் எரியாமல் பாதுகாக்கப்படும்.",
            ],
            "short_notes": [
                "சூத்திரம்: V = I × R (மின்னழுத்தம் = மின்னோட்டம் × மின்தடை).",
                "அலகுகள்: மின்னழுத்தம் (வோல்ட் V), மின்னோட்டம் (ஆம்பியர் A), மின்தடை (ஓம் Ω).",
                "மின்னழுத்தம் மாறாமல் இருக்கும்போது, மின்தடை அதிகரித்தால் மின்னோட்டம் குறையும்.",
                "மற்ற வடிவங்கள்: I = V / R மற்றும் R = V / I.",
            ],
        },
    },
    {
        "triggers": {"python", "programming", "algorithm", "coding", "variable", "loop", "ai", "machine"},
        "topic": "Computer Science",
        "en": {
            "explanation": (
                "An algorithm is simply a clear, step-by-step set of instructions for solving a problem—"
                "just like a cooking recipe. Programming languages such as Python let us write those steps "
                "so a computer can run them accurately and very fast. Using variables (labeled boxes for data), "
                "loops (repeating tasks), and conditions (making decisions), programs power apps and AI systems."
            ),
            "examples": [
                "A GPS maps app runs a shortest-path algorithm to find the quickest route to school.",
                "A Python loop can grade 500 student quiz papers in less than a second.",
                "Video recommendation feeds use machine learning algorithms to learn what topics you enjoy.",
            ],
            "short_notes": [
                "Algorithm = step-by-step plan to solve a problem.",
                "Variables store values like scores, names, or temperatures.",
                "Conditionals (if/else) let code make smart choices.",
                "Loops (for/while) automate repetitive work cleanly.",
            ],
        },
        "ta": {
            "explanation": (
                "அல்காரிதம் (Algorithm) என்பது ஒரு சிக்கலைத் தீர்ப்பதற்கான தெளிவான, படிப்படியான "
                "வழிமுறைகளின் தொகுப்பாகும் — சமையல் குறிப்பைப் போலவே! பைதான் (Python) போன்ற "
                "நிரலாக்க மொழிகள் இந்தப் படிகளைக் கணினிக்குப் புரியும் வகையில் எழுத உதவுகின்றன. "
                "மாறிகள் (Variables), நிபந்தனைகள் (if/else), மற்றும் மடக்குகள் (Loops) மூலம் "
                "நவீன செயலிகளும் செயற்கை நுண்ணறிவு (AI) அமைப்புகளும் இயங்குகின்றன."
            ),
            "examples": [
                "கூகுள் மேப்ஸ் செயலி குறுகிய வழியைக் கண்டுபிடிக்க அல்காரிதத்தைப் பயன்படுத்துகிறது.",
                "ஒரு பைதான் லூப் 500 மாணவர்களின் வினாடி வினா மதிப்பெண்களை நொடியில் கணக்கிடும்.",
                "வீடியோ பரிந்துரை அமைப்புகள் நீங்கள் விரும்பும் பாடங்களைக் கற்றுக்கொள்ள இயந்திரக் கற்றலைப் (ML) பயன்படுத்துகின்றன.",
            ],
            "short_notes": [
                "அல்காரிதம் = ஒரு வேலையை முடிப்பதற்கான படிப்படியான திட்டம்.",
                "மாறிகள் (Variables) பெயர், மதிப்பெண் போன்ற தகவல்களைச் சேமிக்கின்றன.",
                "நிபந்தனைகள் (if/else) முடிவுகளை எடுக்க உதவுகின்றன.",
                "மடக்குகள் (Loops) ஒரே வேலையை மீண்டும் மீண்டும் எளிதாகச் செய்கின்றன.",
            ],
        },
    },
    {
        "triggers": {"quadratic", "equation", "algebra", "pythagoras", "triangle", "math", "சமன்பாடு"},
        "topic": "Mathematics",
        "en": {
            "explanation": (
                "A quadratic equation is an algebraic equation where the highest power of the variable (x) "
                "is 2, written in standard form as ax² + bx + c = 0. While linear equations draw straight lines, "
                "quadratic equations draw curved U-shaped graphs called parabolas. You can solve them by "
                "factoring, completing the square, or using the quadratic formula."
            ),
            "examples": [
                "The curved path of a basketball shot into a hoop follows a quadratic parabola.",
                "Calculating the dimensions of a rectangular garden with a fixed perimeter and area uses a quadratic.",
                "Engineers design curved bridge arches and satellite dishes using parabolic math.",
            ],
            "short_notes": [
                "Standard form: ax² + bx + c = 0 (where a ≠ 0).",
                "Quadratic Formula: x = (-b ± √(b² - 4ac)) / 2a.",
                "The discriminant D = b² - 4ac tells you how many real solutions exist.",
                "If D > 0: two real roots; D = 0: one real root; D < 0: no real roots.",
            ],
        },
        "ta": {
            "explanation": (
                "இருபடிச் சமன்பாடு (Quadratic Equation) என்பது மாறியின் (x) மிக உயர்ந்த அடுக்கு 2 ஆக "
                "இருக்கும் இயற்கணிதச் சமன்பாடு ஆகும் (ax² + bx + c = 0). நேரியல் சமன்பாடுகள் "
                "நேர்கோடுகளைக் கொடுக்கும்; ஆனால் இருபடிச் சமன்பாடுகள் 'U' வடிவிலான பரவளையம் (Parabola) "
                "என்ற வளைவை உருவாக்குகின்றன."
            ),
            "examples": [
                "கூடைப்பந்து வளையத்தை நோக்கி எறியப்படும்போது அது செல்லும் வளைவுப் பாதை ஒரு பரவளையம்.",
                "குறிப்பிட்ட பரப்பளவு கொண்ட செவ்வகத் தோட்டத்தின் நீளம், அகலத்தைக் கணக்கிட இது பயன்படுகிறது.",
                "பாலங்களின் வளைவுகளையும் செயற்கைக்கோள் டிஷ் ஆண்டெனாக்களையும் வடிவமைக்கப் பயன்படுகிறது.",
            ],
            "short_notes": [
                "பொது வடிவம்: ax² + bx + c = 0 (இங்கே a ≠ 0).",
                "இருபடிச் சூத்திரம்: x = (-b ± √(b² - 4ac)) / 2a.",
                "பாகுபடுத்தி D = b² - 4ac என்பது எத்தனை மெய் மூலங்கள் உள்ளன என்பதைக் காட்டும்.",
                "D > 0: 2 மூலங்கள்; D = 0: 1 மூலம்; D < 0: மெய் மூலங்கள் இல்லை.",
            ],
        },
    },
    {
        "triggers": {"dna", "gene", "cell", "mitosis", "biology", "மரபணு", "செல்"},
        "topic": "Biology",
        "en": {
            "explanation": (
                "DNA (Deoxyribonucleic Acid) is like the instruction manual stored inside almost every cell "
                "of your body. Shaped like a twisted ladder called a double helix, DNA carries coded instructions "
                "that determine traits such as eye color, height, and how your cells build proteins to keep you alive."
            ),
            "examples": [
                "Children often share eye color or hair texture with their parents because they inherit DNA.",
                "Forensic scientists compare DNA samples to solve mysteries accurately.",
                "Plant breeders study DNA to develop drought-resistant crops.",
            ],
            "short_notes": [
                "DNA stands for Deoxyribonucleic Acid.",
                "Shape: Double helix (a twisted ladder).",
                "Four chemical bases: A pairs with T; C pairs with G.",
                "Genes are short sections of DNA that code for specific proteins.",
            ],
        },
        "ta": {
            "explanation": (
                "டிஎன்ஏ (DNA) என்பது நம் உடலின் ஒவ்வொரு செல்லுக்குள்ளும் சேமிக்கப்பட்டுள்ள "
                "'வழிகாட்டிப் புத்தகம்' போன்றது. இது முறுக்கப்பட்ட ஏணி போன்ற இரட்டைச் சுருள் (Double Helix) "
                "வடிவத்தைக் கொண்டது. நம் கண் நிறம், உயரம் மற்றும் செல்கள் எவ்வாறு செயல்பட வேண்டும் "
                "என்பதற்கான தகவல்களை இது குறியீடாகக் கொண்டுள்ளது."
            ),
            "examples": [
                "பெற்றோர்களிடமிருந்து DNA கடத்தப்படுவதாலேயே குழந்தைகளின் கண் நிறம் அல்லது முடி அமைப்பு ஒத்திருக்கும்.",
                "தடயவியல் அறிவியலாளர்கள் உண்மையைக் கண்டறிய DNA பரிசோதனையைப் பயன்படுத்துகிறார்கள்.",
                "விவசாய ஆராய்ச்சியாளர்கள் வறட்சியைத் தாங்கும் பயிர்களை உருவாக்க DNA-வை ஆய்வு செய்கிறார்கள்.",
            ],
            "short_notes": [
                "DNA என்பது Deoxyribonucleic Acid என்பதன் சுருக்கம்.",
                "வடிவம்: இரட்டைச் சுருள் (Double Helix).",
                "நான்கு அடிப்படைகள்: A எப்போதும் T உடன்; C எப்போதும் G உடன் இணையும்.",
                "மரபணுக்கள் (Genes) குறிப்பிட்ட புரதங்களை உருவாக்கும் DNA பகுதிகள் ஆகும்.",
            ],
        },
    },
]

# Verified demo MCQ banks keyed by subject for clearly labelled Demo Mode.
DEMO_QUIZ_BANKS: dict[str, list[dict[str, Any]]] = {
    "science": [
        {
            "question": "Which pigment in plant leaves absorbs sunlight for photosynthesis?",
            "options": ["Hemoglobin", "Chlorophyll", "Melanin", "Keratin"],
            "correct_index": 1,
            "explanation": "Chlorophyll is the green pigment in chloroplasts that captures light energy.",
        },
        {
            "question": "What is the SI unit of electrical resistance?",
            "options": ["Volt", "Ampere", "Ohm", "Watt"],
            "correct_index": 2,
            "explanation": "Electrical resistance is measured in Ohms (Ω), named after Georg Ohm.",
        },
        {
            "question": "Which planet is known as the Red Planet?",
            "options": ["Venus", "Jupiter", "Mars", "Saturn"],
            "correct_index": 2,
            "explanation": "Mars appears reddish because iron oxide (rust) covers much of its surface.",
        },
        {
            "question": "What gas do plants mainly release during photosynthesis?",
            "options": ["Nitrogen", "Carbon Dioxide", "Oxygen", "Methane"],
            "correct_index": 2,
            "explanation": "Plants take in carbon dioxide and release oxygen as a byproduct of photosynthesis.",
        },
        {
            "question": "Which part of a cell contains its genetic material (DNA)?",
            "options": ["Nucleus", "Cell Wall", "Vacuole", "Ribosome"],
            "correct_index": 0,
            "explanation": "In eukaryotic cells, DNA is stored safely inside the nucleus.",
        },
        {
            "question": "What is the approximate acceleration due to gravity on Earth?",
            "options": ["3.7 m/s²", "9.8 m/s²", "15.2 m/s²", "24.8 m/s²"],
            "correct_index": 1,
            "explanation": "Standard gravitational acceleration near Earth's surface is about 9.8 m/s².",
        },
        {
            "question": "Which chemical symbol represents Gold on the periodic table?",
            "options": ["Ag", "Gd", "Au", "Fe"],
            "correct_index": 2,
            "explanation": "Au comes from 'aurum', the Latin word for gold.",
        },
        {
            "question": "At what temperature does pure water boil at standard sea-level pressure?",
            "options": ["0°C", "50°C", "100°C", "120°C"],
            "correct_index": 2,
            "explanation": "Pure water boils at 100°C (212°F) at 1 atmosphere of pressure.",
        },
    ],
    "math": [
        {
            "question": "What is the value of x if 2x + 6 = 18?",
            "options": ["4", "5", "6", "12"],
            "correct_index": 2,
            "explanation": "Subtract 6 from both sides: 2x = 12, then divide by 2 to get x = 6.",
        },
        {
            "question": "What is the sum of interior angles in any triangle?",
            "options": ["90°", "180°", "270°", "360°"],
            "correct_index": 1,
            "explanation": "The three interior angles of a Euclidean triangle always add up to 180°.",
        },
        {
            "question": "Which of the following numbers is a prime number?",
            "options": ["15", "21", "29", "33"],
            "correct_index": 2,
            "explanation": "29 is divisible only by 1 and 29; 15, 21, and 33 have other factors.",
        },
        {
            "question": "According to Pythagoras' theorem, for a right triangle with legs 3 and 4, what is the hypotenuse?",
            "options": ["5", "6", "7", "8"],
            "correct_index": 0,
            "explanation": "√(3² + 4²) = √(9 + 16) = √25 = 5.",
        },
        {
            "question": "What is 25% of 240?",
            "options": ["40", "50", "60", "80"],
            "correct_index": 2,
            "explanation": "25% is one quarter; 240 ÷ 4 = 60.",
        },
        {
            "question": "What is the area of a circle with radius r?",
            "options": ["2πr", "πr²", "πd", "r²/2"],
            "correct_index": 1,
            "explanation": "Area of a circle is πr² while circumference is 2πr.",
        },
        {
            "question": "If the discriminant (b² - 4ac) of a quadratic equals 0, how many real roots are there?",
            "options": ["None", "One repeated root", "Two distinct roots", "Infinite roots"],
            "correct_index": 1,
            "explanation": "When b² - 4ac = 0, the formula gives a single repeated real root -b / (2a).",
        },
    ],
    "computer": [
        {
            "question": "Which data structure operates on the LIFO (Last In, First Out) principle?",
            "options": ["Queue", "Stack", "Linked List", "Hash Table"],
            "correct_index": 1,
            "explanation": "A stack adds and removes items from the top, like a stack of plates (LIFO).",
        },
        {
            "question": "What does HTTP stand for?",
            "options": [
                "HyperText Transfer Protocol",
                "High Transmission Text Process",
                "Hyperlink Terminal Transfer Path",
                "Host Text Type Protocol",
            ],
            "correct_index": 0,
            "explanation": "HTTP stands for HyperText Transfer Protocol, used for web communication.",
        },
        {
            "question": "In Python, which keyword is used to define a function?",
            "options": ["func", "define", "def", "function"],
            "correct_index": 2,
            "explanation": "Python uses the `def` keyword followed by the function name and parentheses.",
        },
        {
            "question": "Which SQL command retrieves data from a database table?",
            "options": ["FETCH", "SELECT", "GET", "READ"],
            "correct_index": 1,
            "explanation": "SELECT is the standard SQL statement used to query rows from tables.",
        },
        {
            "question": "What is the average time complexity of Binary Search on a sorted array?",
            "options": ["O(1)", "O(log n)", "O(n)", "O(n²)"],
            "correct_index": 1,
            "explanation": "Binary search halves the remaining search interval on every step, taking O(log n).",
        },
        {
            "question": "Which HTML tag creates a hyperlink?",
            "options": ["<link>", "<href>", "<a>", "<url>"],
            "correct_index": 2,
            "explanation": "The anchor tag `<a>` with an `href` attribute defines a clickable hyperlink.",
        },
    ],
    "general": [
        {
            "question": "Which ocean is the largest and deepest on Earth?",
            "options": ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean", "Pacific Ocean"],
            "correct_index": 3,
            "explanation": "The Pacific Ocean covers about one-third of Earth's surface and holds the Mariana Trench.",
        },
        {
            "question": "Who is known as the Father of the Indian Constitution?",
            "options": [
                "Mahatma Gandhi",
                "Dr. B. R. Ambedkar",
                "Jawaharlal Nehru",
                "Sardar Patel",
            ],
            "correct_index": 1,
            "explanation": "Dr. B. R. Ambedkar chaired the Drafting Committee of the Indian Constitution.",
        },
        {
            "question": "In English grammar, what part of speech describes a noun?",
            "options": ["Verb", "Adverb", "Adjective", "Preposition"],
            "correct_index": 2,
            "explanation": "Adjectives modify or describe nouns (e.g., 'bright student', 'blue sky').",
        },
        {
            "question": "Which ancient Tamil dynasty was renowned for the Brihadeeswarar Temple at Thanjavur?",
            "options": ["Chera", "Chola", "Pandya", "Pallava"],
            "correct_index": 1,
            "explanation": "Emperor Rajaraja Chola I built the Brihadeeswarar Temple around 1010 CE.",
        },
        {
            "question": "What is the study of weather and atmospheric conditions called?",
            "options": ["Geology", "Meteorology", "Ecology", "Astronomy"],
            "correct_index": 1,
            "explanation": "Meteorology focuses on weather, atmosphere, and climate forecasting.",
        },
    ],
}

TAMIL_DEMO_QUIZ_BANKS: dict[str, list[dict[str, Any]]] = {
    "science": [
        {
            "question": "ஒளிச்சேர்க்கைக்கு சூரிய ஒளியை உறிஞ்சும் பச்சை நிறமி எது?",
            "options": ["ஹீமோகுளோபின்", "பச்சையம் (Chlorophyll)", "மெலனின்", "கெரட்டின்"],
            "correct_index": 1,
            "explanation": "இலைகளில் உள்ள பச்சையம் (Chlorophyll) சூரிய ஒளி ஆற்றலை உறிஞ்சுகிறது.",
        },
        {
            "question": "மின்தடையின் (Resistance) SI அலகு என்ன?",
            "options": ["வோல்ட்", "ஆம்பியர்", "ஓம் (Ohm)", "வாட்"],
            "correct_index": 2,
            "explanation": "மின்தடை ஓம் (Ω) என்ற அலகால் அளவிடப்படுகிறது.",
        },
        {
            "question": "'சிவப்புக் கோள்' என்று அழைக்கப்படும் கோள் எது?",
            "options": ["வெள்ளி", "வியாழன்", "செவ்வாய் (Mars)", "சனி"],
            "correct_index": 2,
            "explanation": "செவ்வாய் கோளின் மேற்பரப்பில் இரும்பு ஆக்சைடு அதிகமாக இருப்பதால் சிவப்பாகத் தெரிகிறது.",
        },
        {
            "question": "ஒளிச்சேர்க்கையின் போது தாவரங்கள் வெளியிடும் வாயு எது?",
            "options": ["நைட்ரஜன்", "கார்பன் டை ஆக்சைடு", "ஆக்ஸிஜன்", "மீத்தேன்"],
            "correct_index": 2,
            "explanation": "தாவரங்கள் கார்பன் டை ஆக்சைடை எடுத்துக்கொண்டு ஆக்ஸிஜனை வெளியிடுகின்றன.",
        },
        {
            "question": "செல்லில் மரபணுப் பொருளான DNA எங்கு காணப்படுகிறது?",
            "options": ["உட்கரு (Nucleus)", "செல் சுவர்", "குமிழ்", "ரைபோசோம்"],
            "correct_index": 0,
            "explanation": "யூகாரியோடிக் செல்களில் DNA உட்கருவுக்குள் பாதுகாப்பாக உள்ளது.",
        },
    ],
    "general": [
        {
            "question": "உலகின் மிகப்பெரிய மற்றும் ஆழமான பெருங்கடல் எது?",
            "options": ["அட்லாண்டிக்", "இந்தியப் பெருங்கடல்", "ஆர்க்டிக்", "பசிபிக் பெருங்கடல்"],
            "correct_index": 3,
            "explanation": "பசிபிக் பெருங்கடல் பூமியின் மேற்பரப்பில் மூன்றில் ஒரு பங்கை உள்ளடக்கியது.",
        },
        {
            "question": "தஞ்சை பெரிய கோவிலை கட்டிய தமிழ் மன்னர் யார்?",
            "options": ["சேரன் செங்குட்டுவன்", "ராஜராஜ சோழன்", "நெடுஞ்செழியன்", "மகேந்திரவர்மன்"],
            "correct_index": 1,
            "explanation": "சோழப் பேரரசர் முதலாம் ராஜராஜ சோழன் தஞ்சை பெரிய கோவிலை கட்டினார்.",
        },
        {
            "question": "முக்கோணத்தின் மூன்று உட்கோணங்களின் கூடுதல் எவ்வளவு?",
            "options": ["90°", "180°", "270°", "360°"],
            "correct_index": 1,
            "explanation": "எந்தவொரு முக்கோணத்தின் உட்கோணங்களின் கூடுதல் எப்போதும் 180° ஆகும்.",
        },
        {
            "question": "பெயர்ச்சொல்லை விவரிக்கும் சொல் ஆங்கில இலக்கணத்தில் என்ன?",
            "options": ["Verb", "Adverb", "Adjective", "Preposition"],
            "correct_index": 2,
            "explanation": "Adjective (பெயரடை) ஒரு பெயர்ச்சொல்லின் பண்பை விவரிக்கிறது.",
        },
        {
            "question": "2x + 6 = 18 என்றால் x-இன் மதிப்பு என்ன?",
            "options": ["4", "5", "6", "12"],
            "correct_index": 2,
            "explanation": "2x = 18 - 6 = 12; எனவே x = 6.",
        },
    ],
}

WORD_GUESS_BANK: list[dict[str, str]] = [
    {"word": "GRAVITY", "hint": "Invisible force that pulls objects toward Earth", "category": "Physics"},
    {"word": "NEURON", "hint": "Nerve cell that transmits electrical signals in the brain", "category": "Biology"},
    {"word": "PYTHON", "hint": "Popular beginner-friendly programming language", "category": "Computer Science"},
    {"word": "ALGEBRA", "hint": "Branch of math that uses letters like x and y", "category": "Mathematics"},
    {"word": "OXYGEN", "hint": "Gas released by plants and needed for breathing", "category": "Chemistry"},
    {"word": "ATOM", "hint": "Basic building block of all matter", "category": "Chemistry"},
    {"word": "MATRIX", "hint": "Rectangular grid of numbers arranged in rows and columns", "category": "Mathematics"},
    {"word": "ORBIT", "hint": "Curved path of a planet or moon around another body", "category": "Astronomy"},
    {"word": "BINARY", "hint": "Number system made only of 0s and 1s", "category": "Computer Science"},
    {"word": "ENZYME", "hint": "Biological catalyst that speeds up reactions in cells", "category": "Biology"},
    {"word": "PRISM", "hint": "Glass shape that splits white light into a rainbow", "category": "Physics"},
    {"word": "MONSOON", "hint": "Seasonal wind system bringing heavy rains to India", "category": "Geography"},
]


def get_ai_status() -> dict[str, Any]:
    """Return honest live vs demo AI configuration status."""
    mode, provider = settings.resolve_ai_provider()
    if mode == "live" and provider == "gemini":
        return {
            "mode": "live",
            "provider": "gemini",
            "model": settings.gemini_model,
            "message": f"Connected to Google Gemini ({settings.gemini_model}).",
        }
    if mode == "live" and provider == "openai":
        return {
            "mode": "live",
            "provider": "openai",
            "model": settings.openai_model,
            "message": f"Connected to OpenAI ({settings.openai_model}).",
        }
    return {
        "mode": "demo",
        "provider": "demo",
        "model": None,
        "message": (
            "Demo Mode (no API key configured). Set GEMINI_API_KEY or OPENAI_API_KEY "
            "in backend/.env to enable live AI generation."
        ),
    }


def _extract_json_block(text: str) -> dict[str, Any]:
    """Extract JSON object from an LLM response that may wrap JSON in markdown fences."""
    cleaned = text.strip()
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned, flags=re.IGNORECASE)
    if fence:
        cleaned = fence.group(1).strip()
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ValueError("AI response did not contain a valid JSON object.")
    return json.loads(cleaned[start : end + 1])


async def _call_gemini(prompt: str) -> str:
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent?key={settings.gemini_api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.5, "responseMimeType": "application/json"},
    }
    async with httpx.AsyncClient(timeout=35.0) as client:
        resp = await client.post(url, json=payload)
        resp.raise_for_status()
        data = resp.json()
    return data["candidates"][0]["content"]["parts"][0]["text"]


async def _call_openai(prompt: str) -> str:
    url = "https://api.openai.com/v1/chat/completions"
    headers = {"Authorization": f"Bearer {settings.openai_api_key}"}
    payload = {
        "model": settings.openai_model,
        "temperature": 0.5,
        "response_format": {"type": "json_object"},
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are LearnPlay AI, a warm, crystal-clear tutor for school and college students. "
                    "Always return strict valid JSON matching the requested schema."
                ),
            },
            {"role": "user", "content": prompt},
        ],
    }
    async with httpx.AsyncClient(timeout=35.0) as client:
        resp = await client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
    return data["choices"][0]["message"]["content"]


async def _call_llm_json(prompt: str) -> tuple[dict[str, Any], str]:
    mode, provider = settings.resolve_ai_provider()
    if mode != "live":
        raise RuntimeError("No live AI provider configured.")
    raw = await (_call_gemini(prompt) if provider == "gemini" else _call_openai(prompt))
    parsed = _extract_json_block(raw)
    return parsed, provider


def _demo_explain(question: str, language: str, reason: str | None = None) -> dict[str, Any]:
    """Generate a clearly labelled offline NLP demo explanation."""
    lowered = question.lower()
    keywords = extract_keywords(question, limit=6)
    detected_topic = detect_topic(question)

    matched = None
    for item in DEMO_CONCEPTS:
        if any(trigger in lowered for trigger in item["triggers"]):
            matched = item
            break

    notice = reason or DEMO_NOTICE_NO_KEY

    if matched:
        topic = matched["topic"]
        if language == "ta":
            block = matched["ta"]
            explanation = block["explanation"]
            examples = block["examples"]
            short_notes = block["short_notes"]
        elif language == "both":
            en = matched["en"]
            ta = matched["ta"]
            explanation = f"English:\n{en['explanation']}\n\nதமிழ் (Tamil):\n{ta['explanation']}"
            examples = [f"{e}" for e in en["examples"][:2]] + [f"தமிழ்: {ta['examples'][0]}"]
            short_notes = en["short_notes"][:3] + [f"தமிழ்: {ta['short_notes'][0]}"]
        else:
            block = matched["en"]
            explanation = block["explanation"]
            examples = block["examples"]
            short_notes = block["short_notes"]
        return {
            "topic": topic,
            "explanation": explanation,
            "examples": examples,
            "short_notes": short_notes,
            "keywords": keywords or [topic.lower()],
            "mode": "demo",
            "provider": "demo",
            "demo_notice": notice,
        }

    # Dynamic NLP-structured study guide for arbitrary custom questions (honestly labelled as Demo Mode)
    focus = ", ".join(keywords[:3]) if keywords else question.strip()[:60]
    if language == "ta":
        explanation = (
            f"[டெமோ முறை – நேரடி AI இணைக்கப்படவில்லை] நீங்கள் கேட்ட கேள்வி: \"{question}\". "
            f"இதன் முக்கியத் தலைப்பு: {detected_topic} (முக்கியச் சொற்கள்: {focus}). "
            "இந்தப் பதிப்பில் உண்மையான LLM API விசை அமைக்கப்படாததால், முழுத் தனிப்பயன் தமிழ் விளக்கம் "
            "வழங்க முடியவில்லை. உங்கள் கேள்வியை எளிதாகக் கற்க கீழே உள்ள படிப்படியான குறிப்புகளைப் பயன்படுத்தலாம்; "
            "நேரடி AI பதில்களுக்கு backend/.env கோப்பில் GEMINI_API_KEY அல்லது OPENAI_API_KEY சேர்க்கவும்."
        )
        examples = [
            f"{focus} என்பதன் அன்றாடப் பயன்பாடு ஒன்றை உங்கள் பாடப்புத்தகத்தில் இருந்து கண்டுபிடிக்கவும்.",
            "கற்றுக்கொண்டதை 2–3 எளிய தமிழ் வாக்கியங்களில் ஒரு நண்பருக்கு விளக்கிப் பார்க்கவும்.",
        ]
        short_notes = [
            f"கண்டறியப்பட்ட பாடம் (NLP): {detected_topic}",
            f"முக்கியச் சொற்கள்: {focus}",
            "படி 1: அடிப்படை வரையறையைப் படிக்கவும்.",
            "படி 2: வினாடி வினா (Quiz) மூலம் பயிற்சி செய்யவும்.",
        ]
    elif language == "both":
        explanation = (
            f"English [Demo Mode — no live AI key configured]:\n"
            f"Your question \"{question}\" was classified under {detected_topic} using LearnPlay's Python NLP module "
            f"(detected key terms: {focus}). For a full custom explanation, configure GEMINI_API_KEY or OPENAI_API_KEY "
            "in backend/.env, or try demo-ready topics like Photosynthesis, Gravity, Ohm's Law, Python, Quadratic Equations, or DNA.\n\n"
            f"தமிழ் [டெமோ முறை]:\n"
            f"உங்கள் கேள்வி {detected_topic} பாடப்பிரிவில் வகைப்படுத்தப்பட்டுள்ளது (முக்கியச் சொற்கள்: {focus}). "
            "முழு நேரடி AI விளக்கத்தைப் பெற API விசையைச் சேர்க்கவும்."
        )
        examples = [
            f"Connect '{focus}' to one real-life scenario you see at home or school.",
            f"Try switching to the Quiz Generator with topic '{detected_topic}' to test your memory.",
        ]
        short_notes = [
            f"Subject detected (NLP): {detected_topic}",
            f"Keywords extracted: {focus}",
            "Demo-ready rich bilingual topics: Photosynthesis, Gravity, Ohm's Law, Python, Quadratic Equations, DNA.",
        ]
    else:
        explanation = (
            f"[Demo Mode — no live AI key configured] LearnPlay's local Python NLP analyzer classified your question "
            f"under '{detected_topic}' with key concepts: {focus}. Because no external AI API key is currently set, "
            "I cannot generate a live free-form explanation for this custom prompt. However, you can use the study framework "
            "below, try one of the full bilingual demo concepts (Photosynthesis, Gravity, Ohm's Law, Python, Quadratic Equations, DNA), "
            "or add a GEMINI_API_KEY / OPENAI_API_KEY in backend/.env for real AI tutoring."
        )
        examples = [
            f"Break '{focus}' into a simple definition, a cause-and-effect rule, and one diagram.",
            f"Write down how '{detected_topic}' applies to something you use every day.",
        ]
        short_notes = build_short_notes(
            f"Detected subject is {detected_topic}. Key terms to focus on: {focus}. "
            "Summarize the core rule in one sentence. Practice with 5 MCQs in the Quiz Generator."
        )

    return {
        "topic": detected_topic,
        "explanation": explanation,
        "examples": examples,
        "short_notes": short_notes,
        "keywords": keywords or [detected_topic.lower()],
        "mode": "demo",
        "provider": "demo",
        "demo_notice": notice,
    }


async def explain_concept(question: str, language: str = "en") -> dict[str, Any]:
    """Explain a concept using live AI if configured, otherwise clearly labelled Demo Mode."""
    mode, _ = settings.resolve_ai_provider()
    if mode == "demo":
        return _demo_explain(question, language)

    lang_instruction = {
        "en": "Write everything in clear, simple, beginner-friendly English.",
        "ta": "Write the explanation, examples, and short_notes in clear, natural, beginner-friendly Tamil (தமிழ்). Keep scientific formulas/terms helpful.",
        "both": (
            "Provide the explanation in BOTH English and Tamil (clearly labeled English: and தமிழ்:). "
            "Include examples and short_notes covering both English and Tamil."
        ),
    }[language]

    prompt = f"""
A student asked: "{question}"

{lang_instruction}

Return strictly valid JSON with these exact keys:
{{
  "topic": "Short subject name (e.g., Physics, Biology, Mathematics, Computer Science)",
  "explanation": "Simple beginner-friendly explanation in 1-2 short paragraphs",
  "examples": ["Real-world example 1", "Real-world example 2", "Real-world example 3"],
  "short_notes": ["Concise revision bullet 1", "Concise revision bullet 2", "Concise revision bullet 3", "Concise revision bullet 4"]
}}
"""
    try:
        data, provider = await _call_llm_json(prompt)
        explanation = str(data.get("explanation", "")).strip()
        examples = [str(e).strip() for e in data.get("examples", []) if str(e).strip()][:5]
        short_notes = [str(n).strip() for n in data.get("short_notes", []) if str(n).strip()][:6]
        if not explanation:
            raise ValueError("Empty explanation returned by AI.")
        return {
            "topic": str(data.get("topic") or detect_topic(question)).strip()[:120],
            "explanation": explanation,
            "examples": examples or ["Try connecting this concept to an everyday object around you."],
            "short_notes": short_notes or build_short_notes(explanation),
            "keywords": extract_keywords(f"{question} {explanation}", limit=6),
            "mode": "live",
            "provider": provider,
            "demo_notice": None,
        }
    except Exception as exc:
        fallback_reason = (
            f"Demo Mode fallback: Live AI API call failed ({type(exc).__name__}: {str(exc)[:140]}). "
            "Showing clearly labelled offline NLP demo output instead."
        )
        return _demo_explain(question, language, reason=fallback_reason)


def _select_demo_quiz(topic: str, num_questions: int, language: str) -> list[dict[str, Any]]:
    lowered = topic.lower()
    if any(k in lowered for k in ["math", "algebra", "geometry", "calculus", "equation", "number"]):
        pool_key = "math"
    elif any(k in lowered for k in ["computer", "python", "code", "program", "ai", "sql", "web", "java", "data"]):
        pool_key = "computer"
    elif any(k in lowered for k in ["bio", "chem", "phys", "science", "plant", "cell", "gravity", "ohm", "dna", "atom", "space"]):
        pool_key = "science"
    else:
        pool_key = "general"

    if language == "ta":
        base_pool = TAMIL_DEMO_QUIZ_BANKS.get(
            "science" if pool_key == "science" else "general",
            TAMIL_DEMO_QUIZ_BANKS["general"],
        )
        all_items = list(base_pool)
        other_key = "general" if pool_key == "science" else "science"
        all_items.extend(TAMIL_DEMO_QUIZ_BANKS[other_key])
    else:
        all_items = list(DEMO_QUIZ_BANKS[pool_key])
        for key, items in DEMO_QUIZ_BANKS.items():
            if key != pool_key:
                all_items.extend(items)

    # Take matching pool first, then fill if more requested
    primary = list(all_items[: len(DEMO_QUIZ_BANKS.get(pool_key, [])) if language == "en" else 5])
    remainder = all_items[len(primary) :]
    random.shuffle(primary)
    selected = primary[:num_questions]
    if len(selected) < num_questions:
        random.shuffle(remainder)
        selected.extend(remainder[: num_questions - len(selected)])

    return [
        {
            "id": idx + 1,
            "question": q["question"],
            "options": list(q["options"]),
            "correct_index": int(q["correct_index"]),
            "explanation": q["explanation"],
        }
        for idx, q in enumerate(selected)
    ]


async def generate_quiz(
    topic: str,
    difficulty: str = "medium",
    num_questions: int = 5,
    language: str = "en",
) -> dict[str, Any]:
    """Generate a multiple-choice quiz with 4 options per question."""
    mode, _ = settings.resolve_ai_provider()
    if mode == "demo":
        return {
            "topic": topic,
            "difficulty": difficulty,
            "language": language,
            "questions": _select_demo_quiz(topic, num_questions, language),
            "mode": "demo",
            "provider": "demo",
            "demo_notice": (
                "Demo Mode active: Questions were pulled from LearnPlay's curated offline practice bank "
                "because no live AI API key is configured in backend/.env. Add GEMINI_API_KEY or OPENAI_API_KEY "
                "for freshly AI-generated quizzes on any custom topic."
            ),
        }

    lang_label = "Tamil (தமிழ்)" if language == "ta" else "clear simple English"
    prompt = f"""
Generate exactly {num_questions} multiple-choice quiz questions on the topic: "{topic}".
Difficulty: {difficulty}.
Language: {lang_label}.

Rules:
- Every question MUST have exactly 4 distinct answer options.
- `correct_index` MUST be an integer 0, 1, 2, or 3 pointing to the single correct option.
- Include a brief, helpful educational explanation for why the correct answer is right.

Return strictly valid JSON matching:
{{
  "questions": [
    {{
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_index": 0,
      "explanation": "Why this answer is correct"
    }}
  ]
}}
"""
    try:
        data, provider = await _call_llm_json(prompt)
        raw_qs = data.get("questions", [])
        validated: list[dict[str, Any]] = []
        for idx, item in enumerate(raw_qs[:num_questions]):
            options = [str(opt).strip() for opt in item.get("options", [])]
            correct_idx = int(item.get("correct_index", -1))
            q_text = str(item.get("question", "")).strip()
            expl = str(item.get("explanation", "")).strip()
            if q_text and len(options) == 4 and 0 <= correct_idx <= 3:
                validated.append(
                    {
                        "id": idx + 1,
                        "question": q_text,
                        "options": options,
                        "correct_index": correct_idx,
                        "explanation": expl or "Review the core concept behind this question.",
                    }
                )
        if len(validated) < min(3, num_questions):
            raise ValueError("AI returned insufficient valid MCQ items.")
        return {
            "topic": topic,
            "difficulty": difficulty,
            "language": language,
            "questions": validated,
            "mode": "live",
            "provider": provider,
            "demo_notice": None,
        }
    except Exception as exc:
        return {
            "topic": topic,
            "difficulty": difficulty,
            "language": language,
            "questions": _select_demo_quiz(topic, num_questions, language),
            "mode": "demo",
            "provider": "demo",
            "demo_notice": (
                f"Demo Mode fallback: Live AI quiz generation failed ({type(exc).__name__}). "
                "Using curated offline practice bank instead."
            ),
        }


def build_recommendations_from_analytics(
    topic_stats: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Analyze real topic-wise quiz performance to recommend weak topics and practice questions."""
    if not topic_stats:
        return [
            {
                "topic": "Photosynthesis & Biology Basics",
                "priority": "medium",
                "reason": "You haven't taken a quiz yet! Starting with a core topic builds your baseline.",
                "action": "Ask the AI Assistant about Photosynthesis and take a 5-question Easy quiz.",
                "practice_questions": [
                    "Which pigment absorbs sunlight inside green plant leaves?",
                    "What are the two main products of photosynthesis?",
                    "Where in the cell is DNA stored?",
                ],
            },
            {
                "topic": "Algebra & Equations",
                "priority": "medium",
                "reason": "Foundational math boosts problem-solving speed across Physics and Computer Science.",
                "action": "Try the Math Challenge game for 3 minutes, then generate a Mathematics quiz.",
                "practice_questions": [
                    "Solve for x: 2x + 6 = 18.",
                    "What is the sum of interior angles in any triangle?",
                ],
            },
        ]

    recommendations: list[dict[str, Any]] = []
    sorted_topics = sorted(topic_stats, key=lambda t: t["average_score"])

    for item in sorted_topics:
        avg = item["average_score"]
        topic = item["topic"]
        lower = topic.lower()

        if any(k in lower for k in ["math", "algebra", "equation", "geometry"]):
            prompts = [
                f"Solve a step-by-step practice problem in {topic} and verify by substitution.",
                "Explain the difference between a linear and quadratic equation in your own words.",
                "If a right triangle has legs 6 and 8, what is the hypotenuse?",
            ]
        elif any(k in lower for k in ["bio", "photo", "dna", "cell"]):
            prompts = [
                f"Write 3 bullet notes summarizing the key process in {topic}.",
                "Compare how plants make food with how humans obtain energy.",
                "Which cell organelle holds genetic instructions (DNA)?",
            ]
        elif any(k in lower for k in ["phys", "gravity", "ohm", "force", "electric"]):
            prompts = [
                f"State the main formula used in {topic} along with its SI units.",
                "Use Ohm's Law (V = IR) to find current when V = 12V and R = 4Ω.",
                "Give one everyday example showing gravity or friction in action.",
            ]
        elif any(k in lower for k in ["comp", "python", "code", "sql", "ai", "algo"]):
            prompts = [
                f"Trace a simple {topic} example step by step on paper.",
                "What is the difference between a Stack (LIFO) and a Queue (FIFO)?",
                "Why is binary search faster than linear search on sorted data?",
            ]
        else:
            prompts = [
                f"Review 3 key terms related to {topic} using the AI Learning Assistant.",
                f"Retake a Medium-difficulty quiz on {topic} aiming for 80%+.",
                f"Explain {topic} to a friend in two simple sentences.",
            ]

        if avg < 60:
            recommendations.append(
                {
                    "topic": topic,
                    "priority": "high",
                    "reason": f"Average score is {avg:.1f}% across {item['attempts']} attempt(s) — identified as a weak area.",
                    "action": f"Study {topic} in the AI Assistant (English or Tamil), then retry an Easy quiz.",
                    "practice_questions": prompts,
                }
            )
        elif avg < 80:
            recommendations.append(
                {
                    "topic": topic,
                    "priority": "medium",
                    "reason": f"Average score is {avg:.1f}% — close to mastery! Targeted practice will push you past 85%.",
                    "action": f"Take a Medium quiz on {topic} and review missed explanations.",
                    "practice_questions": prompts[:2],
                }
            )

    if not recommendations:
        strongest = sorted_topics[-1]
        recommendations.append(
            {
                "topic": f"Level Up Beyond {strongest['topic']}",
                "priority": "low",
                "reason": f"Awesome work! You averaged {strongest['average_score']:.1f}% in {strongest['topic']}.",
                "action": "Challenge yourself with a Hard quiz or explore a new subject like Computer Science or Physics.",
                "practice_questions": [
                    "Try a 10-question Hard quiz in a brand-new subject.",
                    "Ask the AI Assistant to connect two topics you already mastered.",
                ],
            }
        )

    return recommendations[:5]
