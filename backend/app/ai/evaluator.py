from datetime import date
from typing import Any, Dict, List, Optional

from app.ai.matcher import ItemSnapshot, evaluate_item_pair


def compute_classification_metrics(
    labeled_pairs: List[Dict[str, Any]],
    threshold: float = 45.0,
    weights: Optional[Dict[str, float]] = None,
) -> Dict[str, Any]:
    """
    Evaluate AI matching quality on labeled (lost, found, expected_match) pairs.
    Returns precision, recall, f1_score, accuracy, and confusion counts.
    """
    tp = fp = tn = fn = 0
    detailed_results = []

    for idx, pair in enumerate(labeled_pairs):
        result = evaluate_item_pair(pair["lost"], pair["found"], weights=weights)
        predicted = result["match_percentage"] >= threshold
        actual = bool(pair["expected_match"])

        if predicted and actual:
            tp += 1
        elif predicted and not actual:
            fp += 1
        elif not predicted and not actual:
            tn += 1
        else:
            fn += 1

        detailed_results.append(
            {
                "pair_id": pair.get("id", idx + 1),
                "label": pair.get("label", f"Pair {idx + 1}"),
                "expected_match": actual,
                "predicted_match": predicted,
                "match_percentage": result["match_percentage"],
                "component_scores": {
                    "text": result["text_score"],
                    "category": result["category_score"],
                    "color": result["color_score"],
                    "image": result["image_score"],
                    "location": result["location_score"],
                    "date": result["date_score"],
                },
                "summary": result["explanation"]["summary"],
            }
        )

    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0
    accuracy = (tp + tn) / len(labeled_pairs) if labeled_pairs else 0.0

    return {
        "threshold_percent": threshold,
        "total_pairs": len(labeled_pairs),
        "tp": tp,
        "fp": fp,
        "tn": tn,
        "fn": fn,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1_score": round(f1, 4),
        "accuracy": round(accuracy, 4),
        "results": detailed_results,
    }


def get_benchmark_sample_pairs() -> List[Dict[str, Any]]:
    """Built-in campus evaluation dataset including the prompt's library backpack scenario."""
    return [
        {
            "id": 1,
            "label": "Black backpack / Black school bag at Library",
            "expected_match": True,
            "lost": ItemSnapshot(
                item_name="Black backpack",
                description="Black backpack left in study area, contains notebooks and pens",
                category_id=1,
                category_name="Bags & Backpacks",
                color="Black",
                location_name="University library",
                latitude=37.4275,
                longitude=-122.1697,
                item_date=date(2026, 12, 1),
            ),
            "found": ItemSnapshot(
                item_name="Black school bag",
                description="Found black school bag with books inside near reading tables",
                category_id=1,
                category_name="Bags & Backpacks",
                color="Black",
                location_name="Near university library",
                latitude=37.4279,
                longitude=-122.1695,
                item_date=date(2026, 12, 1),
            ),
        },
        {
            "id": 2,
            "label": "Silver MacBook Air at Engineering Hall",
            "expected_match": True,
            "lost": ItemSnapshot(
                item_name="Silver MacBook Air 13-inch",
                description="Apple laptop in gray sleeve with university sticker",
                category_id=2,
                category_name="Electronics",
                color="Silver",
                brand="Apple",
                location_name="Engineering Building Room 204",
                latitude=37.4285,
                longitude=-122.1720,
                item_date=date(2026, 12, 2),
            ),
            "found": ItemSnapshot(
                item_name="Gray Apple laptop",
                description="MacBook found in protective sleeve at Engineering Hall",
                category_id=2,
                category_name="Electronics",
                color="Gray",
                brand="Apple",
                location_name="Engineering Hall",
                latitude=37.4286,
                longitude=-122.1721,
                item_date=date(2026, 12, 3),
            ),
        },
        {
            "id": 3,
            "label": "Blue water bottle vs Red leather wallet (Mismatch)",
            "expected_match": False,
            "lost": ItemSnapshot(
                item_name="Blue HydroFlask water bottle",
                description="Stainless steel insulated water bottle 32oz",
                category_id=7,
                category_name="Personal Accessories",
                color="Blue",
                location_name="Campus Recreation Center",
                latitude=37.4310,
                longitude=-122.1600,
                item_date=date(2026, 12, 1),
            ),
            "found": ItemSnapshot(
                item_name="Red leather wallet",
                description="Small red wallet containing transit pass",
                category_id=7,
                category_name="Personal Accessories",
                color="Red",
                location_name="Student Union Cafeteria",
                latitude=37.4240,
                longitude=-122.1750,
                item_date=date(2026, 12, 10),
            ),
        },
        {
            "id": 4,
            "label": "Black Sony headphones vs Black backpack (Same color, different item)",
            "expected_match": False,
            "lost": ItemSnapshot(
                item_name="Black Sony wireless headphones",
                description="Over-ear noise cancelling headphones in black case",
                category_id=2,
                category_name="Electronics",
                color="Black",
                brand="Sony",
                location_name="Science Lecture Theatre",
                latitude=37.4290,
                longitude=-122.1710,
                item_date=date(2026, 12, 4),
            ),
            "found": ItemSnapshot(
                item_name="Black backpack",
                description="Canvas backpack with sports clothes",
                category_id=1,
                category_name="Bags & Backpacks",
                color="Black",
                location_name="Sports Complex",
                latitude=37.4350,
                longitude=-122.1620,
                item_date=date(2026, 12, 12),
            ),
        },
        {
            "id": 5,
            "label": "Student ID card at Cafeteria",
            "expected_match": True,
            "lost": ItemSnapshot(
                item_name="University Student ID Card",
                description="Plastic campus access badge in clear lanyard holder",
                category_id=3,
                category_name="IDs & Cards",
                color="White",
                location_name="Main Cafeteria",
                latitude=37.4250,
                longitude=-122.1700,
                item_date=date(2026, 12, 5),
            ),
            "found": ItemSnapshot(
                item_name="Campus ID Badge with lanyard",
                description="Student access card inside clear holder found near counter",
                category_id=3,
                category_name="IDs & Cards",
                color="White",
                location_name="Cafeteria",
                latitude=37.4251,
                longitude=-122.1702,
                item_date=date(2026, 12, 5),
            ),
        },
        {
            "id": 6,
            "label": "Silver car keys with blue fob",
            "expected_match": True,
            "lost": ItemSnapshot(
                item_name="Silver Honda keys with blue keychain",
                description="Set of two keys with blue rubber fob",
                category_id=4,
                category_name="Keys & Access",
                color="Silver and Blue",
                location_name="North Parking Lot",
                latitude=37.4320,
                longitude=-122.1680,
                item_date=date(2026, 12, 6),
            ),
            "found": ItemSnapshot(
                item_name="Car key and fob",
                description="Metal key set on blue fob found beside parking kiosk",
                category_id=4,
                category_name="Keys & Access",
                color="Blue",
                location_name="North Parking Lot",
                latitude=37.4322,
                longitude=-122.1681,
                item_date=date(2026, 12, 7),
            ),
        },
    ]
