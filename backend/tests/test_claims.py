from datetime import date
from tests.conftest import login_headers


def test_ownership_claim_and_moderator_approval_workflow(client):
    h_owner = login_headers(client, "student1@test.edu", "StudentPass123")
    h_finder = login_headers(client, "student2@test.edu", "StudentPass123")
    h_mod = login_headers(client, "mod@test.edu", "ModPass123")

    lost_res = client.post(
        "/api/v1/lost-items",
        headers=h_owner,
        json={
            "category_id": 2,
            "item_name": "Silver MacBook Air",
            "description": "Apple MacBook Air in gray sleeve",
            "color": "Silver",
            "location_name": "Engineering Building",
            "date_lost": str(date.today()),
        },
    )
    lost_id = lost_res.json()["id"]

    found_res = client.post(
        "/api/v1/found-items",
        headers=h_finder,
        json={
            "category_id": 2,
            "item_name": "Apple laptop",
            "description": "Silver MacBook found in Engineering Building sleeve",
            "color": "Silver",
            "sensitive_details": "Wallpaper shows Golden Gate Bridge",
            "location_name": "Engineering Building",
            "date_found": str(date.today()),
            "holding_location": "Security Office",
        },
    )
    found_id = found_res.json()["id"]

    # Owner submits claim with proof
    claim_res = client.post(
        "/api/v1/claims",
        headers=h_owner,
        json={
            "found_item_id": found_id,
            "lost_item_id": lost_id,
            "proof_description": "My wallpaper is the Golden Gate Bridge and serial ends in 42X.",
            "serial_or_identifier": "SN-999-42X",
        },
    )
    assert claim_res.status_code == 201
    claim_id = claim_res.json()["id"]

    # Regular user cannot approve claim
    forbidden = client.post(
        f"/api/v1/claims/{claim_id}/review",
        headers=h_owner,
        json={"decision": "approved"},
    )
    assert forbidden.status_code == 403

    # Moderator approves claim -> marks items recovered
    approve_res = client.post(
        f"/api/v1/claims/{claim_id}/review",
        headers=h_mod,
        json={
            "decision": "approved",
            "review_notes": "Verified wallpaper and serial",
            "handover_location": "Security Desk",
        },
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["status"] == "approved"

    # Verify recovered item status
    found_after = client.get(f"/api/v1/found-items/{found_id}").json()
    assert found_after["status"] == "recovered"
