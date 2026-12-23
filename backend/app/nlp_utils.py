"""Python-based NLP utilities for keyword extraction, topic detection, readability, and note structuring."""

from __future__ import annotations

import re
from collections import Counter

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "between", "by", "can", "could",
    "describe", "did", "do", "does", "explain", "for", "from", "give", "how",
    "in", "into", "is", "it", "its", "like", "me", "meaning", "mean", "more",
    "not", "of", "on", "or", "please", "short", "simple", "tell", "that", "the",
    "their", "them", "then", "there", "these", "this", "to", "understand", "us",
    "was", "we", "were", "what", "when", "where", "which", "who", "why", "will",
    "with", "work", "works", "would", "you", "your", "about", "define", "definition",
    "concept", "difference", "example", "examples", "notes", "help", "learn",
}

TOPIC_KEYWORDS: dict[str, set[str]] = {
    "Physics": {
        "force", "gravity", "newton", "motion", "velocity", "acceleration", "energy",
        "power", "electricity", "voltage", "current", "circuit", "magnet", "light",
        "optics", "wave", "sound", "quantum", "thermodynamics", "heat", "pressure",
        "momentum", "friction", "atom", "relativity", "speed", "mass", "ohm",
    },
    "Biology": {
        "cell", "dna", "rna", "gene", "genetics", "photosynthesis", "mitosis", "meiosis",
        "protein", "enzyme", "bacteria", "virus", "heart", "brain", "blood", "organ",
        "ecosystem", "evolution", "plant", "respiration", "digestion", "nervous",
        "immune", "hormone", "chromosome", "oxygen", "chlorophyll", "neuron",
    },
    "Chemistry": {
        "acid", "base", "ph", "molecule", "compound", "element", "periodic", "reaction",
        "bond", "ionic", "covalent", "electron", "proton", "neutron", "solution",
        "oxidation", "reduction", "catalyst", "carbon", "organic", "gas", "mole",
        "chemical", "water", "salt", "metal", "nonmetal", "isotope",
    },
    "Mathematics": {
        "algebra", "equation", "linear", "quadratic", "calculus", "derivative",
        "integral", "matrix", "vector", "probability", "statistics", "geometry",
        "triangle", "pythagoras", "circle", "angle", "fraction", "ratio", "percent",
        "number", "prime", "logarithm", "trigonometry", "sine", "cosine", "function",
        "polynomial", "theorem", "graph", "mean", "median", "mode",
    },
    "Computer Science": {
        "algorithm", "python", "javascript", "java", "react", "html", "css", "code",
        "programming", "database", "sql", "api", "network", "internet", "recursion",
        "loop", "array", "tree", "binary", "sorting", "ai", "machine", "learning",
        "neural", "encryption", "data", "structure", "variable", "class", "object",
        "fastapi", "software", "cloud", "cybersecurity",
    },
    "History": {
        "war", "revolution", "empire", "civilization", "independence", "king",
        "queen", "ancient", "medieval", "modern", "treaty", "colony", "freedom",
        "gandhi", "chola", "pallava", "mughal", "roman", "greek", "century", "history",
        "world", "industrial", "democracy", "constitution",
    },
    "Geography": {
        "earth", "continent", "ocean", "climate", "weather", "monsoon", "river",
        "mountain", "volcano", "earthquake", "atmosphere", "latitude", "longitude",
        "soil", "forest", "desert", "population", "map", "tectonic", "rain", "wind",
    },
    "English Grammar": {
        "noun", "verb", "adjective", "adverb", "tense", "grammar", "sentence",
        "metaphor", "simile", "poem", "essay", "voice", "active", "passive",
        "preposition", "pronoun", "clause", "conjunction", "punctuation", "synonym",
    },
}


def tokenize(text: str) -> list[str]:
    """Tokenize English and Tamil words cleanly."""
    cleaned = re.sub(r"[^\w\s\u0B80-\u0BFF]", " ", text.lower())
    return [tok for tok in cleaned.split() if len(tok) > 1]


def extract_keywords(text: str, limit: int = 6) -> list[str]:
    """Extract top educational keywords using frequency and stopword filtering."""
    tokens = [t for t in tokenize(text) if t not in STOPWORDS and not t.isdigit()]
    if not tokens:
        return []
    counts = Counter(tokens)
    ordered = sorted(counts.items(), key=lambda item: (-item[1], -len(item[0]), item[0]))
    return [word for word, _ in ordered[:limit]]


def detect_topic(text: str) -> str:
    """Classify a student question into a core school/university subject."""
    tokens = set(tokenize(text))
    best_topic = "General Studies"
    best_score = 0
    for topic, vocab in TOPIC_KEYWORDS.items():
        overlap = len(tokens & vocab)
        if overlap > best_score:
            best_score = overlap
            best_topic = topic
    return best_topic


def estimate_readability(text: str) -> str:
    """Estimate beginner-friendliness using average sentence length and word length."""
    sentences = [s.strip() for s in re.split(r"[.!?।]+", text) if s.strip()]
    words = [w for w in tokenize(text) if w.isascii()]
    if not words:
        return "Beginner-friendly"
    avg_sentence_len = len(words) / max(len(sentences), 1)
    avg_word_len = sum(len(w) for w in words) / len(words)
    if avg_sentence_len <= 14 and avg_word_len <= 5.2:
        return "Easy (Beginner)"
    if avg_sentence_len <= 20 and avg_word_len <= 6.2:
        return "Moderate (Intermediate)"
    return "Detailed (Advanced)"


def build_short_notes(text: str, max_notes: int = 4) -> list[str]:
    """Extract concise bullet notes from longer explanatory text."""
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", text.strip()) if len(s.strip()) > 12]
    notes: list[str] = []
    for sentence in sentences:
        if len(notes) >= max_notes:
            break
        trimmed = sentence.rstrip(".")
        if len(trimmed) > 120:
            trimmed = trimmed[:117].rsplit(" ", 1)[0] + "..."
        notes.append(trimmed)
    return notes


def normalize_topic_label(topic: str) -> str:
    """Standardize user-entered topic strings for analytics grouping."""
    cleaned = " ".join(topic.strip().split())
    return cleaned.title() if cleaned else "General"
