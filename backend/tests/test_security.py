from datetime import date
from tests.conftest import login_headers


def test_rbac_blocks_regular_user_from_admin_endpoints(client):
    h_student = login_headers(client, "student1@test.edu", "StudentPass123")
    assert client.get("/api/v1/admin/stats", headers=h_student).status_code == 403
    assert client.get("/api/v1/users", headers=h_student).status_code == 403
    assert client.get("/api/v1/admin/audit-logs", headers=h_student).status_code == 403


def test_rejects_malicious_non_image_upload(client):
    h_student = login_headers(client, "student1@test.edu", "StudentPass123")
    lost_res = client.post(
        "/api/v1/lost-items",
        headers=h_student,
        json={
            "category_id": 2,
            "item_name": "Phone",
            "description": "Lost smartphone in cafeteria",
            "color": "Black",
            "location_name": "Cafeteria",
            "date_lost": str(date.today()),
        },
    )
    lost_id = lost_res.json()["id"]

    bad_upload = client.post(
        f"/api/v1/lost-items/{lost_id}/images",
        headers=h_student,
        files={"file": ("shell.php", b"<?php echo 'hack'; ?>", "application/x-php")},
    )
    assert bad_upload.status_code == 400

    fake_png = client.post(
        f"/api/v1/lost-items/{lost_id}/images",
        headers=h_student,
        files={"file": ("fake.png", b"not-a-real-png-binary", "image/png")},
    )
    assert fake_png.status_code == 400


def test_sql_injection_payload_in_search_is_safely_parameterized(client):
    res = client.get("/api/v1/items/browse", params={"q": "'; DROP TABLE users; --"})
    assert res.status_code == 200
    assert res.json()["total"] == 0


def test_production_environment_rejects_default_secret_key():
    import pytest
    from pydantic import ValidationError
    from app.core.config import Settings

    with pytest.raises(ValidationError):
        Settings(
            ENVIRONMENT="production",
            SECRET_KEY="dev-secret-key-change-in-production-min-32-chars-long",
        )
