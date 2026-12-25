from datetime import date, timedelta
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def _auth_headers(email: str, password: str) -> dict:
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"


def test_role_based_access_control():
    admin_h = _auth_headers("admin@workshop.local", "admin123")
    tech_h = _auth_headers("tech@workshop.local", "tech123")
    staff_h = _auth_headers("staff@workshop.local", "staff123")

    # Staff cannot create a machine
    r_staff = client.post(
        "/api/v1/machines",
        json={"name": "Lathe X1", "code": "LTH-99", "category": "Lathe"},
        headers=staff_h,
    )
    assert r_staff.status_code == 403

    # Technician cannot view admin analytics
    r_tech_rep = client.get("/api/v1/reports/analytics", headers=tech_h)
    assert r_tech_rep.status_code == 403

    # Admin can view analytics
    r_admin_rep = client.get("/api/v1/reports/analytics", headers=admin_h)
    assert r_admin_rep.status_code == 200
    assert "machine_availability_pct" in r_admin_rep.json()


def test_machine_service_breakdown_flow():
    admin_h = _auth_headers("admin@workshop.local", "admin123")
    tech_h = _auth_headers("tech@workshop.local", "tech123")

    # Create machine
    m_resp = client.post(
        "/api/v1/machines",
        json={
            "name": "Surface Grinder G2",
            "code": "GRD-201",
            "category": "Grinder",
            "service_interval_days": 45,
        },
        headers=admin_h,
    )
    assert m_resp.status_code == 201, m_resp.text
    machine_id = m_resp.json()["id"]

    # Record service as technician
    s_resp = client.post(
        "/api/v1/services",
        json={
            "machine_id": machine_id,
            "service_date": date.today().isoformat(),
            "description": "Replaced grinding wheel and dressed spindle.",
            "cost": 150.5,
        },
        headers=tech_h,
    )
    assert s_resp.status_code == 201, s_resp.text
    expected_next = (date.today() + timedelta(days=45)).isoformat()
    assert s_resp.json()["next_service_date"] == expected_next

    # Report breakdown
    b_resp = client.post(
        "/api/v1/breakdowns",
        json={
            "machine_id": machine_id,
            "title": "Coolant pump noise",
            "description": "Loud cavitation sound during wet grinding.",
            "priority": "high",
        },
        headers=tech_h,
    )
    assert b_resp.status_code == 201, b_resp.text
    breakdown_id = b_resp.json()["id"]

    # Resolve breakdown
    r_resp = client.put(
        f"/api/v1/breakdowns/{breakdown_id}",
        json={
            "status": "resolved",
            "resolution_notes": "Replaced impeller seal.",
            "repair_cost": 75.0,
        },
        headers=tech_h,
    )
    assert r_resp.status_code == 200
    assert r_resp.json()["status"] == "resolved"

    # Dashboard summary
    d_resp = client.get("/api/v1/dashboard/summary", headers=admin_h)
    assert d_resp.status_code == 200
    assert d_resp.json()["total_machines"] >= 4

    # Notifications
    n_resp = client.get("/api/v1/notifications", headers=admin_h)
    assert n_resp.status_code == 200
    assert isinstance(n_resp.json(), list)

    # Offline batch sync
    sync_resp = client.post(
        "/api/v1/sync/batch",
        json={
            "operations": [
                {
                    "client_op_id": "op-1",
                    "entity_type": "service_records",
                    "entity_id": "66666666-6666-6666-6666-666666666661",
                    "operation": "upsert",
                    "payload": {
                        "machine_id": machine_id,
                        "service_date": date.today().isoformat(),
                        "description": "Offline synced inspection.",
                        "cost": 25.0,
                    },
                    "client_updated_at": "2026-12-25T10:00:00Z",
                }
            ]
        },
        headers=tech_h,
    )
    assert sync_resp.status_code == 200
    assert "op-1" in sync_resp.json()["applied_ids"]
