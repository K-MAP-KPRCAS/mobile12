from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import ensure_workshop_id, get_current_user, require_roles
from app.core.store import get_store
from app.models.schemas import (
    BreakdownCreate,
    BreakdownOut,
    BreakdownPriority,
    BreakdownStatus,
    BreakdownUpdate,
    ProfileOut,
    UserRole,
)

router = APIRouter(prefix="/api/v1/breakdowns", tags=["breakdowns"])


@router.get("", response_model=List[BreakdownOut])
async def list_breakdowns(
    machine_id: Optional[UUID] = Query(default=None),
    status_filter: Optional[BreakdownStatus] = Query(default=None, alias="status"),
    priority: Optional[BreakdownPriority] = Query(default=None),
    user: ProfileOut = Depends(get_current_user),
):
    ws_id = ensure_workshop_id(user)
    items = await get_store().list_breakdowns(ws_id)

    if machine_id:
        items = [b for b in items if b.machine_id == machine_id]
    if status_filter:
        items = [b for b in items if b.status == status_filter]
    if priority:
        items = [b for b in items if b.priority == priority]

    return sorted(items, key=lambda x: x.reported_at, reverse=True)


@router.post("", response_model=BreakdownOut, status_code=status.HTTP_201_CREATED)
async def create_breakdown(
    body: BreakdownCreate,
    user: ProfileOut = Depends(require_roles(UserRole.ADMIN, UserRole.TECHNICIAN)),
):
    ws_id = ensure_workshop_id(user)
    store = get_store()
    machine = await store.get_machine(ws_id, str(body.machine_id))
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found in workshop.")
    return await store.create_breakdown(ws_id, str(user.id), body.model_dump())


@router.put("/{breakdown_id}", response_model=BreakdownOut)
async def update_breakdown(
    breakdown_id: UUID,
    body: BreakdownUpdate,
    user: ProfileOut = Depends(require_roles(UserRole.ADMIN, UserRole.TECHNICIAN)),
):
    ws_id = ensure_workshop_id(user)
    updated = await get_store().update_breakdown(
        ws_id, str(breakdown_id), body.model_dump(exclude_none=True)
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Breakdown report not found.")
    return updated
