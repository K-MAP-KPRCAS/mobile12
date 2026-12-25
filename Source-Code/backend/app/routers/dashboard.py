from datetime import date

from fastapi import APIRouter, Depends

from app.core.security import ensure_workshop_id, get_current_user
from app.core.store import get_store
from app.models.schemas import BreakdownStatus, MachineStatus, ProfileOut

router = APIRouter(prefix="/api/v1/dashboard", tags=["dashboard"])


@router.get("/summary")
async def get_dashboard_summary(user: ProfileOut = Depends(get_current_user)):
    ws_id = ensure_workshop_id(user)
    store = get_store()
    machines = await store.list_machines(ws_id)
    services = await store.list_services(ws_id)
    breakdowns = await store.list_breakdowns(ws_id)

    today = date.today()
    upcoming = []
    due_today = []
    overdue = []

    for m in machines:
        if m.status == MachineStatus.INACTIVE or not m.next_service_date:
            continue
        diff = (m.next_service_date - today).days
        if diff < 0:
            overdue.append(m)
        elif diff == 0:
            due_today.append(m)
        elif diff <= 14:
            upcoming.append(m)

    active_breakdowns = [b for b in breakdowns if b.status != BreakdownStatus.RESOLVED]

    recent = []
    for s in sorted(services, key=lambda x: x.created_at, reverse=True)[:5]:
        recent.append(
            {
                "id": f"svc-{s.id}",
                "type": "service",
                "title": f"Service recorded ({s.service_date})",
                "subtitle": s.description[:80],
                "timestamp": s.created_at.isoformat(),
            }
        )
    for b in sorted(breakdowns, key=lambda x: x.reported_at, reverse=True)[:5]:
        recent.append(
            {
                "id": f"brk-{b.id}",
                "type": "breakdown",
                "title": f"Breakdown: {b.title}",
                "subtitle": f"Priority {b.priority.value.upper()} • {b.status.value}",
                "timestamp": b.reported_at.isoformat(),
            }
        )
    recent.sort(key=lambda x: x["timestamp"], reverse=True)

    return {
        "total_machines": len(machines),
        "active_machines": sum(1 for m in machines if m.status == MachineStatus.ACTIVE),
        "maintenance_machines": sum(1 for m in machines if m.status == MachineStatus.MAINTENANCE),
        "breakdown_machines": sum(1 for m in machines if m.status == MachineStatus.BREAKDOWN),
        "upcoming_services_count": len(upcoming),
        "due_today_count": len(due_today),
        "overdue_services_count": len(overdue),
        "open_breakdowns_count": len(active_breakdowns),
        "upcoming_services": upcoming + due_today,
        "overdue_services": overdue,
        "active_breakdowns": active_breakdowns,
        "recent_activities": recent[:8],
    }
