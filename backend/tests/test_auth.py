from tests.conftest import login_headers


def test_register_and_login_flow(client):
    reg_res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "New Campus User",
            "email": "newuser@test.edu",
            "password": "Password123",
            "affiliation": "Student",
        },
    )
    assert reg_res.status_code == 201
    data = reg_res.json()
    assert "access_token" in data
    assert data["user"]["role"]["name"] == "user"
    assert "password_hash" not in data["user"]

    me_res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {data['access_token']}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "newuser@test.edu"


def test_duplicate_email_rejected(client):
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Duplicate",
            "email": "student1@test.edu",
            "password": "Password123",
        },
    )
    assert res.status_code == 409


def test_password_reset_flow(client, db_session):
    from app.services.auth_service import request_password_reset

    raw_token = request_password_reset(db_session, "student1@test.edu")
    assert raw_token is not None

    confirm_res = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"token": raw_token, "new_password": "UpdatedPass999"},
    )
    assert confirm_res.status_code == 200

    headers = login_headers(client, "student1@test.edu", "UpdatedPass999")
    assert "Authorization" in headers


def test_password_reset_endpoint_triggers_email_delivery(client, monkeypatch):
    sent = []

    def fake_send(email, full_name, token):
        sent.append((email, full_name, token))
        return True

    monkeypatch.setattr("app.services.auth_service.send_password_reset_email", fake_send)

    res = client.post("/api/v1/auth/password-reset/request", json={"email": "student1@test.edu"})
    assert res.status_code == 200
    assert "token" not in res.json()
    assert len(sent) == 1
    assert sent[0][0] == "student1@test.edu"
    assert sent[0][2]

    confirm_res = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"token": sent[0][2], "new_password": "ResetViaEmail123"},
    )
    assert confirm_res.status_code == 200
