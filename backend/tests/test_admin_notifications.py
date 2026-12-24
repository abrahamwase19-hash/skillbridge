from datetime import date
from tests.conftest import login_headers


def test_notifications_and_admin_dashboard(client):
    h_student = login_headers(client, "student1@test.edu", "StudentPass123")
    h_finder = login_headers(client, "student2@test.edu", "StudentPass123")
    h_admin = login_headers(client, "admin@test.edu", "AdminPass123")

    client.post(
        "/api/v1/lost-items",
        headers=h_student,
        json={
            "category_id": 1,
            "item_name": "Black backpack",
            "description": "Black backpack with notebooks at library",
            "color": "Black",
            "location_name": "University library",
            "date_lost": str(date.today()),
        },
    )
    client.post(
        "/api/v1/found-items",
        headers=h_finder,
        json={
            "category_id": 1,
            "item_name": "Black school bag",
            "description": "Black school bag with books near library",
            "color": "Black",
            "location_name": "Near university library",
            "date_found": str(date.today()),
        },
    )

    notif_res = client.get("/api/v1/notifications", headers=h_student)
    assert notif_res.status_code == 200
    assert len(notif_res.json()) >= 1

    unread_res = client.get("/api/v1/notifications/unread-count", headers=h_student)
    assert unread_res.json()["unread_count"] >= 1

    read_all = client.post("/api/v1/notifications/read-all", headers=h_student)
    assert read_all.status_code == 200

    stats_res = client.get("/api/v1/admin/stats", headers=h_admin)
    assert stats_res.status_code == 200
    assert stats_res.json()["kpis"]["total_users"] == 4
    assert stats_res.json()["kpis"]["total_lost_items"] == 1
    assert stats_res.json()["kpis"]["total_found_items"] == 1


def test_admin_category_crud_and_persisted_weights(client):
    h_student = login_headers(client, "student1@test.edu", "StudentPass123")
    h_admin = login_headers(client, "admin@test.edu", "AdminPass123")

    # Regular users cannot create categories
    forbidden = client.post(
        "/api/v1/categories",
        headers=h_student,
        json={"name": "Lab Gear", "description": "Goggles and lab coats"},
    )
    assert forbidden.status_code == 403

    created = client.post(
        "/api/v1/categories",
        headers=h_admin,
        json={"name": "Lab Gear", "description": "Goggles and lab coats"},
    )
    assert created.status_code == 201
    cat_id = created.json()["id"]
    assert created.json()["slug"] == "lab-gear"

    updated = client.patch(
        f"/api/v1/categories/{cat_id}",
        headers=h_admin,
        json={"name": "Lab Equipment"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Lab Equipment"

    deleted = client.delete(f"/api/v1/categories/{cat_id}", headers=h_admin)
    assert deleted.status_code == 204

    # Updating AI match weights persists across reads
    new_weights = {
        "text": 0.30,
        "category": 0.15,
        "color": 0.10,
        "image": 0.25,
        "location": 0.10,
        "date": 0.10,
    }
    put_res = client.put("/api/v1/matches/weights", headers=h_admin, json=new_weights)
    assert put_res.status_code == 200
    get_res = client.get("/api/v1/matches/weights", headers=h_admin)
    assert get_res.status_code == 200
    assert get_res.json()["text"] == 0.30
    assert get_res.json()["image"] == 0.25
