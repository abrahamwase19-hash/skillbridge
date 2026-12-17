from datetime import date
from io import BytesIO
from PIL import Image

from app.ai import (
    ItemSnapshot,
    compute_classification_metrics,
    evaluate_item_pair,
    extract_image_features,
    get_benchmark_sample_pairs,
)


def _img_bytes(rgb):
    img = Image.new("RGB", (96, 96), color=rgb)
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_library_backpack_vs_school_bag_match():
    lost = ItemSnapshot(
        item_name="Black backpack",
        description="University library. Contains notebooks.",
        category_id=1,
        category_name="Bags & Backpacks",
        color="Black",
        location_name="University library",
        item_date=date(2026, 12, 1),
    )
    found = ItemSnapshot(
        item_name="Black school bag",
        description="Near university library. Contains books.",
        category_id=1,
        category_name="Bags & Backpacks",
        color="Black",
        location_name="Near university library",
        item_date=date(2026, 12, 1),
    )
    result = evaluate_item_pair(lost, found)
    assert result["match_percentage"] >= 50.0
    assert result["category_score"] == 1.0
    assert result["color_score"] == 1.0
    assert "Category" in result["explanation"]["matching_attributes"]


def test_opencv_image_similarity_differentiates_colors():
    black_feat = extract_image_features(_img_bytes((15, 15, 15)))
    similar_black_feat = extract_image_features(_img_bytes((22, 22, 22)))
    red_feat = extract_image_features(_img_bytes((220, 20, 20)))

    lost_black = ItemSnapshot(
        item_name="Black wallet",
        description="Leather wallet",
        category_id=7,
        category_name="Personal Accessories",
        color="Black",
        location_name="Library",
        item_date=date(2026, 12, 1),
        image_features=black_feat,
    )
    found_black = ItemSnapshot(
        item_name="Black wallet",
        description="Leather wallet",
        category_id=7,
        category_name="Personal Accessories",
        color="Black",
        location_name="Library",
        item_date=date(2026, 12, 1),
        image_features=similar_black_feat,
    )
    found_red = ItemSnapshot(
        item_name="Red wallet",
        description="Leather wallet",
        category_id=7,
        category_name="Personal Accessories",
        color="Red",
        location_name="Library",
        item_date=date(2026, 12, 1),
        image_features=red_feat,
    )
    score_same = evaluate_item_pair(lost_black, found_black)
    score_diff = evaluate_item_pair(lost_black, found_red)
    assert score_same["image_score"] > score_diff["image_score"]
    assert score_same["match_percentage"] > score_diff["match_percentage"]


def test_ai_evaluation_precision_recall_f1():
    pairs = get_benchmark_sample_pairs()
    metrics = compute_classification_metrics(pairs, threshold=45.0)
    assert metrics["total_pairs"] == len(pairs)
    assert 0.0 <= metrics["precision"] <= 1.0
    assert 0.0 <= metrics["recall"] <= 1.0
    assert 0.0 <= metrics["f1_score"] <= 1.0
    assert metrics["f1_score"] >= 0.8
