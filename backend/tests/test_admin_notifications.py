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
