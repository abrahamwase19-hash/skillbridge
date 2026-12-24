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

    with pytest.raises(ValidationError):
        Settings(
            ENVIRONMENT="production",
            SECRET_KEY="toEGM-TAQEhR6RvopRITsOcKC0BA7KnI8Nxr-h_GBVedQGrlelJswLq84Gl_pmSd",
        )


def test_change_password_enforces_complexity_and_mine_requires_auth(client):
    h_student = login_headers(client, "student1@test.edu", "StudentPass123")
    weak_pw = client.post(
        "/api/v1/auth/change-password",
        headers=h_student,
        json={"current_password": "StudentPass123", "new_password": "12345678"},
    )
    assert weak_pw.status_code == 422

    assert client.get("/api/v1/lost-items", params={"mine": "true"}).status_code == 401
    assert client.get("/api/v1/found-items", params={"mine": "true"}).status_code == 401


def test_removed_item_hidden_and_csv_formula_escaped(client):
    h_student = login_headers(client, "student1@test.edu", "StudentPass123")
    h_admin = login_headers(client, "admin@test.edu", "AdminPass123")

    lost_res = client.post(
        "/api/v1/lost-items",
        headers=h_student,
        json={
            "category_id": 1,
            "item_name": "=CMD('calc')",
            "description": "Backpack with formula name test",
            "color": "Black",
            "location_name": "Library",
            "date_lost": str(date.today()),
        },
    )
    assert lost_res.status_code == 201
    item_id = lost_res.json()["id"]

    csv_res = client.get("/api/v1/admin/reports/export", headers=h_admin)
    assert csv_res.status_code == 200
    assert "'=CMD('calc')" in csv_res.text

    mod_res = client.patch(
        f"/api/v1/admin/reports/lost/{item_id}/moderate",
        headers=h_admin,
        json={"status": "removed", "moderation_note": "Spam"},
    )
    assert mod_res.status_code == 200

    assert client.get(f"/api/v1/lost-items/{item_id}").status_code == 404
    assert client.get(f"/api/v1/lost-items/{item_id}", headers=h_admin).status_code == 200


def test_claim_validates_match_and_blocks_proof_upload_after_finalization(client):
    from io import BytesIO
    from PIL import Image
    import uuid

    h_owner = login_headers(client, "student1@test.edu", "StudentPass123")
    h_finder = login_headers(client, "student2@test.edu", "StudentPass123")
    h_mod = login_headers(client, "mod@test.edu", "ModPass123")

    found_res = client.post(
        "/api/v1/found-items",
        headers=h_finder,
        json={
            "category_id": 2,
            "item_name": "USB-C Charger",
            "description": "White laptop charger found in lecture hall",
            "color": "White",
            "location_name": "Science Hall",
            "date_found": str(date.today()),
            "holding_location": "Security Desk",
        },
    )
    found_id = found_res.json()["id"]

    bad_match_claim = client.post(
        "/api/v1/claims",
        headers=h_owner,
        json={
            "found_item_id": found_id,
            "match_id": str(uuid.uuid4()),
            "proof_description": "My charger has initials AB scratched on the plug.",
        },
    )
    assert bad_match_claim.status_code == 404

    claim_res = client.post(
        "/api/v1/claims",
        headers=h_owner,
        json={
            "found_item_id": found_id,
            "proof_description": "My charger has initials AB scratched on the plug.",
        },
    )
    assert claim_res.status_code == 201
    claim_id = claim_res.json()["id"]

    approve = client.post(
        f"/api/v1/claims/{claim_id}/review",
        headers=h_mod,
        json={"decision": "approved"},
    )
    assert approve.status_code == 200

    img = Image.new("RGB", (32, 32), color=(10, 20, 30))
    buf = BytesIO()
    img.save(buf, format="PNG")
    late_proof = client.post(
        f"/api/v1/claims/{claim_id}/proof-image",
        headers=h_owner,
        files={"file": ("proof.png", buf.getvalue(), "image/png")},
    )
    assert late_proof.status_code == 400


def test_seed_demo_data_skips_demo_users_in_production(db_session, monkeypatch):
    from app.models import User
    from app.services.seed_service import seed_demo_data
    from app.core.config import settings

    db_session.query(User).delete()
    db_session.commit()

    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    seed_demo_data(db_session)
    assert db_session.query(User).count() == 0


def test_websocket_message_auth(client):
    h_student = login_headers(client, "student1@test.edu", "StudentPass123")
    token = h_student["Authorization"].split(" ", 1)[1]

    with client.websocket_connect("/api/v1/ws/notifications") as ws:
        ws.send_json({"type": "auth", "token": token})
        hello = ws.receive_json()
        assert hello["event"] == "connected"
        ws.send_text("ping")
        assert ws.receive_json()["event"] == "pong"
