from dataclasses import dataclass
from datetime import date
import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from app.ai.geo_temporal import compute_date_similarity, compute_location_similarity
from app.ai.image_similarity import compute_image_similarity
from app.ai.preprocessor import compute_color_similarity
from app.ai.text_similarity import compute_text_similarity

WEIGHTS_FILE = Path(__file__).resolve().parent / "weights.json"
AI_WEIGHTS_SETTING_KEY = "ai_match_weights"

DEFAULT_WEIGHTS: Dict[str, float] = {
    "text": 0.25,
    "category": 0.15,
    "color": 0.10,
    "image": 0.30,
    "location": 0.10,
    "date": 0.10,
}


def get_match_weights(db: Optional[Any] = None) -> Dict[str, float]:
    """Load current AI matching weights from DB settings, disk fallback, or defaults."""
    if db is not None:
        try:
            from app.models import SystemSetting

            row = db.query(SystemSetting).filter(SystemSetting.key == AI_WEIGHTS_SETTING_KEY).first()
            if row and isinstance(row.value, dict) and all(k in row.value for k in DEFAULT_WEIGHTS):
                return {k: float(row.value[k]) for k in DEFAULT_WEIGHTS}
        except Exception:
            pass

    if WEIGHTS_FILE.is_file():
        try:
            data = json.loads(WEIGHTS_FILE.read_text(encoding="utf-8"))
            if all(k in data for k in DEFAULT_WEIGHTS):
                return {k: float(data[k]) for k in DEFAULT_WEIGHTS}
        except Exception:
            pass
    return dict(DEFAULT_WEIGHTS)


def set_match_weights(new_weights: Dict[str, float], db: Optional[Any] = None) -> Dict[str, float]:
    """Validate and persist updated matching weights to DB settings (and local fallback)."""
    total = sum(float(new_weights[k]) for k in DEFAULT_WEIGHTS)
    if abs(total - 1.0) > 1e-4:
        raise ValueError(f"Weights must sum to 1.0 (got {total:.4f})")
    clean = {k: round(float(new_weights[k]), 4) for k in DEFAULT_WEIGHTS}

    if db is not None:
        from app.models import SystemSetting

        row = db.query(SystemSetting).filter(SystemSetting.key == AI_WEIGHTS_SETTING_KEY).first()
        if row:
            row.value = clean
        else:
            db.add(SystemSetting(key=AI_WEIGHTS_SETTING_KEY, value=clean))
        db.flush()

    try:
        WEIGHTS_FILE.write_text(json.dumps(clean, indent=2), encoding="utf-8")
    except Exception:
        pass
    return clean


def compute_category_similarity(
    cat_a_id: int,
    cat_b_id: int,
    parent_a_id: Optional[int] = None,
    parent_b_id: Optional[int] = None,
) -> float:
    if cat_a_id == cat_b_id:
        return 1.0
    if parent_a_id and parent_a_id == cat_b_id:
        return 0.6
    if parent_b_id and parent_b_id == cat_a_id:
        return 0.6
    if parent_a_id and parent_b_id and parent_a_id == parent_b_id:
        return 0.5
    return 0.0


@dataclass
class ItemSnapshot:
    item_name: str
    description: str
    category_id: int
    category_name: str
    color: str
    location_name: str
    item_date: date
    brand: Optional[str] = None
    parent_category_id: Optional[int] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    image_features: Optional[Dict[str, Any]] = None
    local_image_path: Optional[str] = None


def evaluate_item_pair(
    lost: ItemSnapshot,
    found: ItemSnapshot,
    weights: Optional[Dict[str, float]] = None,
) -> Dict[str, Any]:
    """
    Compute the weighted multi-factor AI similarity score between a lost item and a found item.
    Formula:
      Score = (Text * w_t) + (Category * w_cat) + (Color * w_col) +
              (Image * w_img) + (Location * w_loc) + (Date * w_date)
    Normalized to 0-100%.
    """
    w = weights or get_match_weights()

    lost_text = f"{lost.item_name} {lost.brand or ''} {lost.description}"
    found_text = f"{found.item_name} {found.brand or ''} {found.description}"
    text_score, shared_keywords = compute_text_similarity(lost_text, found_text)

    category_score = compute_category_similarity(
        lost.category_id,
        found.category_id,
        lost.parent_category_id,
        found.parent_category_id,
    )
    color_score = compute_color_similarity(lost.color, found.color)
    image_score = compute_image_similarity(
        lost.image_features,
        found.image_features,
        lost.local_image_path,
        found.local_image_path,
    )
    location_score = compute_location_similarity(
        lost.location_name,
        found.location_name,
        lost.latitude,
        lost.longitude,
        found.latitude,
        found.longitude,
    )
    date_score = compute_date_similarity(lost.item_date, found.item_date)

    weighted_sum = (
        text_score * w["text"]
        + category_score * w["category"]
        + color_score * w["color"]
        + image_score * w["image"]
        + location_score * w["location"]
        + date_score * w["date"]
    )
    match_percentage = round(min(max(weighted_sum * 100.0, 0.0), 100.0), 2)

    matching_attributes: List[str] = []
    reasons: List[str] = []

    if text_score >= 0.45:
        matching_attributes.append("Description & Name")
        kw_preview = ", ".join(shared_keywords[:5])
        reasons.append(f"strong text similarity ({round(text_score * 100)}%, shared terms: {kw_preview})")
    elif text_score >= 0.25:
        matching_attributes.append("Partial Text Keywords")
        reasons.append(f"moderate text overlap ({round(text_score * 100)}%)")

    if category_score >= 0.99:
        matching_attributes.append("Category")
        reasons.append(f"exact category match ({lost.category_name})")
    elif category_score > 0:
        matching_attributes.append("Related Category")
        reasons.append("related item categories")

    if color_score >= 0.6:
        matching_attributes.append("Color")
        reasons.append(f"matching color ({lost.color} / {found.color})")

    if image_score >= 0.55:
        matching_attributes.append("Visual Image Similarity")
        reasons.append(f"high visual image similarity ({round(image_score * 100)}%)")
    elif not lost.image_features or not found.image_features:
        reasons.append("image comparison skipped (one or both items lack photos)")

    if location_score >= 0.5:
        matching_attributes.append("Campus Location")
        reasons.append(f"close campus proximity ({lost.location_name} vs {found.location_name})")

    if date_score >= 0.6:
        matching_attributes.append("Date Proximity")
        reasons.append("consistent lost/found dates")

    summary = (
        "Potential match based on " + "; ".join(reasons) + "."
        if reasons
        else "Low overall attribute overlap between these reports."
    )

    return {
        "match_percentage": match_percentage,
        "text_score": text_score,
        "category_score": category_score,
        "color_score": color_score,
        "image_score": image_score,
        "location_score": location_score,
        "date_score": date_score,
        "explanation": {
            "summary": summary,
            "matching_attributes": matching_attributes,
            "shared_keywords": shared_keywords,
            "weights_used": w,
        },
    }
