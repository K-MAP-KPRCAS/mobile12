from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import ensure_workshop_id, get_current_user, require_roles
from app.core.store import get_store
from app.models.schemas import (
    MachineCreate,
    MachineOut,
    MachineStatus,
    MachineUpdate,
    ProfileOut,
    UserRole,
)

router = APIRouter(prefix="/api/v1/machines", tags=["machines"])


@router.get("", response_model=List[MachineOut])
async def list_machines(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[MachineStatus] = Query(default=None, alias="status"),
    category: Optional[str] = Query(default=None),
    user: ProfileOut = Depends(get_current_user),
):
    ws_id = ensure_workshop_id(user)
    items = await get_store().list_machines(ws_id)

    if status_filter:
        items = [m for m in items if m.status == status_filter]
    if category:
        items = [m for m in items if m.category.lower() == category.lower()]
    if search:
        q = search.strip().lower()
        items = [
            m
            for m in items
            if q in m.name.lower()
            or q in m.code.lower()
            or (m.location and q in m.location.lower())
            or q in m.category.lower()
        ]
    return items


@router.get("/{machine_id}", response_model=MachineOut)
async def get_machine(
    machine_id: UUID,
    user: ProfileOut = Depends(get_current_user),
):
    ws_id = ensure_workshop_id(user)
    machine = await get_store().get_machine(ws_id, str(machine_id))
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found.")
    return machine


@router.post("", response_model=MachineOut, status_code=status.HTTP_201_CREATED)
async def create_machine(
    body: MachineCreate,
    user: ProfileOut = Depends(require_roles(UserRole.ADMIN)),
):
    ws_id = ensure_workshop_id(user)
    return await get_store().create_machine(ws_id, body.model_dump())


@router.put("/{machine_id}", response_model=MachineOut)
async def update_machine(
    machine_id: UUID,
    body: MachineUpdate,
    user: ProfileOut = Depends(require_roles(UserRole.ADMIN)),
):
    ws_id = ensure_workshop_id(user)
    updated = await get_store().update_machine(
        ws_id, str(machine_id), body.model_dump(exclude_none=True)
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Machine not found.")
    return updated


@router.post("/{machine_id}/deactivate", response_model=MachineOut)
async def deactivate_machine(
    machine_id: UUID,
    user: ProfileOut = Depends(require_roles(UserRole.ADMIN)),
):
    ws_id = ensure_workshop_id(user)
    updated = await get_store().update_machine(
        ws_id, str(machine_id), {"status": MachineStatus.INACTIVE}
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Machine not found.")
    return updated
