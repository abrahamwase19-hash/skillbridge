import re
from typing import Dict, List, Set

STOPWORDS: Set[str] = {
    "a", "an", "the", "and", "or", "in", "on", "at", "near", "by", "with", "of",
    "to", "for", "from", "is", "was", "it", "my", "some", "contains", "containing",
    "inside", "found", "lost", "item", "around", "beside", "outside",
}

SYNONYM_MAP: Dict[str, str] = {
    "schoolbag": "backpack",
    "school": "backpack",
    "bag": "backpack",
    "rucksack": "backpack",
    "knapsack": "backpack",
    "bookbag": "backpack",
    "notebooks": "book",
    "notebook": "book",
    "books": "book",
    "textbook": "book",
    "textbooks": "book",
    "journals": "book",
    "smartphone": "phone",
    "iphone": "phone",
    "android": "phone",
    "mobile": "phone",
    "cellphone": "phone",
    "earphones": "headphones",
    "earbuds": "headphones",
    "airpods": "headphones",
    "headset": "headphones",
    "macbook": "laptop",
    "ultrabook": "laptop",
    "computer": "laptop",
    "purse": "wallet",
    "billfold": "wallet",
    "cardholder": "wallet",
    "tumbler": "bottle",
    "flask": "bottle",
    "thermos": "bottle",
    "spectacles": "glasses",
    "eyeglasses": "glasses",
    "sunglasses": "glasses",
    "spectacle": "glasses",
    "keychain": "key",
    "keys": "key",
    "keyfob": "key",
    "fob": "key",
    "charger": "adapter",
    "cable": "adapter",
    "powerbank": "battery",
    "hoodie": "jacket",
    "sweater": "jacket",
    "coat": "jacket",
    "jumper": "jacket",
    "university": "campus",
    "college": "campus",
}

COLOR_GROUPS: Dict[str, str] = {
    "black": "black",
    "charcoal": "black",
    "jet": "black",
    "onyx": "black",
    "ebony": "black",
    "dark": "black",
    "white": "white",
    "ivory": "white",
    "cream": "white",
    "offwhite": "white",
    "gray": "gray",
    "grey": "gray",
    "silver": "gray",
    "slate": "gray",
    "ash": "gray",
    "blue": "blue",
    "navy": "blue",
    "cobalt": "blue",
    "azure": "blue",
    "teal": "blue",
    "cyan": "blue",
    "red": "red",
    "crimson": "red",
    "maroon": "red",
    "burgundy": "red",
    "scarlet": "red",
    "green": "green",
    "olive": "green",
    "emerald": "green",
    "mint": "green",
    "lime": "green",
    "yellow": "yellow",
    "gold": "yellow",
    "amber": "yellow",
    "orange": "orange",
    "coral": "orange",
    "peach": "orange",
    "purple": "purple",
    "violet": "purple",
    "lavender": "purple",
    "pink": "pink",
    "magenta": "pink",
    "rose": "pink",
    "brown": "brown",
    "tan": "brown",
    "beige": "brown",
    "khaki": "brown",
    "camel": "brown",
}

RELATED_COLORS: Dict[str, Set[str]] = {
    "black": {"gray", "blue"},
    "gray": {"black", "white"},
    "blue": {"black", "purple"},
    "red": {"orange", "pink", "brown"},
    "brown": {"orange", "yellow", "red"},
    "yellow": {"orange", "brown"},
    "orange": {"red", "yellow", "brown"},
    "pink": {"red", "purple"},
    "purple": {"blue", "pink"},
}


def tokenize_and_normalize(text: str) -> List[str]:
    """Normalize text into stemmed/synonym-mapped tokens."""
    if not text:
        return []
    cleaned = re.sub(r"[^a-z0-9\s]", " ", text.lower())
    # Merge two-word phrases before token splitting
    cleaned = cleaned.replace("school bag", "schoolbag").replace("power bank", "powerbank")
    tokens = []
    for tok in cleaned.split():
        if tok in STOPWORDS or len(tok) <= 1:
            continue
        mapped = SYNONYM_MAP.get(tok, tok)
        if mapped.endswith("s") and len(mapped) > 4 and mapped not in SYNONYM_MAP:
            mapped = mapped[:-1]
        tokens.append(mapped)
    return tokens


def normalize_text(text: str) -> str:
    return " ".join(tokenize_and_normalize(text))


def normalize_color_tokens(color_str: str) -> Set[str]:
    if not color_str:
        return set()
    cleaned = re.sub(r"[^a-z\s]", " ", color_str.lower())
    result = set()
    for tok in cleaned.split():
        if tok in COLOR_GROUPS:
            result.add(COLOR_GROUPS[tok])
        elif tok not in STOPWORDS:
            result.add(tok)
    return result


def compute_color_similarity(color_a: str, color_b: str) -> float:
    """Return color similarity in [0, 1] using synonym normalization and perceptual relation."""
    set_a = normalize_color_tokens(color_a)
    set_b = normalize_color_tokens(color_b)
    if not set_a or not set_b:
        return 0.0

    intersection = set_a.intersection(set_b)
    if intersection:
        union = set_a.union(set_b)
        return round(0.6 + 0.4 * (len(intersection) / len(union)), 4)

    for ca in set_a:
        for cb in set_b:
            if cb in RELATED_COLORS.get(ca, set()):
                return 0.45

    return 0.0
