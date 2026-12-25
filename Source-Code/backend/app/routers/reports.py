from collections import defaultdict
from fastapi import APIRouter, Depends

from app.core.security import ensure_workshop_id, require_roles
from app.core.store import get_store
from app.models.schemas import (
    BreakdownPriority,
    BreakdownStatus,
    MachineStatus,
    ProfileOut,
    UserRole,
)

router = APIRouter(prefix="/api/v1/reports", tags=["reports"])


@router.get("/analytics")
async def get_analytics(
    user: ProfileOut = Depends(require_roles(UserRole.ADMIN)),
):
    ws_id = ensure_workshop_id(user)
    store = get_store()
    machines = await store.list_machines(ws_id)
    services = await store.list_services(ws_id)
    breakdowns = await store.list_breakdowns(ws_id)

    total_service_cost = sum(s.cost for s in services)
    total_repair_cost = sum(b.repair_cost for b in breakdowns)

    non_inactive = [m for m in machines if m.status != MachineStatus.INACTIVE]
    active_count = sum(1 for m in non_inactive if m.status == MachineStatus.ACTIVE)
    availability = round((active_count / len(non_inactive) * 100), 1) if non_inactive else 100.0

    monthly = defaultdict(lambda: {"service_cost": 0.0, "repair_cost": 0.0})
    machine_costs = defaultdict(float)

    for s in services:
        month_key = s.service_date.strftime("%Y-%m")
        monthly[month_key]["service_cost"] += s.cost
        machine_costs[str(s.machine_id)] += s.cost

    for b in breakdowns:
        month_key = b.reported_at.strftime("%Y-%m")
        monthly[month_key]["repair_cost"] += b.repair_cost
        machine_costs[str(b.machine_id)] += b.repair_cost

    machine_names = {str(m.id): m.name for m in machines}
    top_cost = sorted(
        [
            {
                "machine_id": mid,
                "machine_name": machine_names.get(mid, "Unknown Machine"),
                "total_cost": round(cost, 2),
            }
            for mid, cost in machine_costs.items()
        ],
        key=lambda x: x["total_cost"],
        reverse=True,
    )[:5]

    priority_counts = {p.value: 0 for p in BreakdownPriority}
    for b in breakdowns:
        priority_counts[b.priority.value] += 1

    return {
        "total_service_cost": round(total_service_cost, 2),
        "total_repair_cost": round(total_repair_cost, 2),
        "total_maintenance_expense": round(total_service_cost + total_repair_cost, 2),
        "total_services_completed": len(services),
        "total_breakdowns": len(breakdowns),
        "resolved_breakdowns": sum(1 for b in breakdowns if b.status == BreakdownStatus.RESOLVED),
        "open_breakdowns": sum(1 for b in breakdowns if b.status != BreakdownStatus.RESOLVED),
        "machine_availability_pct": availability,
        "monthly_expenses": [
            {"month": m, **vals} for m, vals in sorted(monthly.items())
        ],
        "breakdowns_by_priority": priority_counts,
        "top_cost_machines": top_cost,
    }
