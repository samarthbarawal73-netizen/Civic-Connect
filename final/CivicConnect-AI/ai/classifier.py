"""Heuristic AI classifier for civic complaints.

Prototype version: keyword-based classification into the four required
categories. Swap `classify()` for a real model (e.g. CLIP / a fine-tuned
CNN served via an API) without changing the callers.
"""

CATEGORIES = ["pothole", "garbage", "water_leakage", "streetlight"]

KEYWORDS = {
    "pothole": ["pothole", "road", "crack", "asphalt", "street damage", "bump", "hole", "pavement"],
    "garbage": ["garbage", "trash", "waste", "dump", "bin", "litter", "rubbish", "overflowing"],
    "water_leakage": ["water", "leak", "pipe", "drain", "flood", "sewage", "overflow", "leakage"],
    "streetlight": ["light", "lamp", "streetlight", "dark", "bulb", "lighting", "street light"],
}


def classify(title: str, description: str = "", filename: str = "") -> dict:
    text = f"{title} {description} {filename}".lower()
    scores = {cat: sum(1 for w in words if w in text) for cat, words in KEYWORDS.items()}

    best = max(scores, key=scores.get)
    best_score = scores[best]

    if best_score == 0:
        return {"category": None, "confidence": 0.0}

    total = sum(scores.values()) or 1
    confidence = round(min(0.97, 0.55 + 0.12 * best_score + 0.1 * (best_score / total)), 2)
    return {"category": best, "confidence": confidence}
