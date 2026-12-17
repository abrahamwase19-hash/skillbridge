from datetime import date
from io import BytesIO
from PIL import Image

from tests.conftest import login_headers


def _make_test_png(color=(20, 20, 20)) -> bytes:
    img = Image.new("RGB", (64, 64), color=color)
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_lost_and_found_reporting_and_browse(client):
    h1 = login_headers(client, "student1@test.edu", "StudentPass123")
    h2 = login_headers(client, "student2@test.edu", "StudentPass123")

    lost_res = client.post(
        "/api/v1/lost-items",
        headers=h1,
        json={
            "category_id": 1,
            "item_name": "Black backpack",
            "description": "Black backpack left at university library containing notebooks",
            "color": "Black",
            "distinctive_features": "Hidden stitch inside pocket",
            "location_name": "University library",
            "date_lost": str(date.today()),
        },
    )
    assert lost_res.status_code == 201
    lost_id = lost_res.json()["id"]

    found_res = client.post(
        "/api/v1/found-items",
        headers=h2,
        json={
            "category_id": 1,
            "item_name": "Black school bag",
            "description": "Found black school bag near university library with books inside",
            "color": "Black",
            "sensitive_details": "Contains 2 spiral notebooks",
            "location_name": "Near university library",
            "date_found": str(date.today()),
            "holding_location": "Security Desk",
        },
    )
    assert found_res.status_code == 201
    found_data = found_res.json()
    assert found_data["matches_found_count"] >= 1

    # Upload valid image
    img_res = client.post(
        f"/api/v1/lost-items/{lost_id}/images",
        headers=h1,
        files={"file": ("bag.png", _make_test_png(), "image/png")},
        data={"is_primary": "true"},
    )
    assert img_res.status_code == 201

    # Browse & search
    browse_res = client.get("/api/v1/items/browse", params={"q": "backpack", "item_type": "lost"})
    assert browse_res.status_code == 200
    assert browse_res.json()["total"] == 1
    # Public viewer must not see distinctive_features
    assert "distinctive_features" not in browse_res.json()["items"][0]
