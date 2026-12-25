from datetime import date
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import ensure_workshop_id, get_current_user, require_roles
from app.core.store import get_store
from app.models.schemas import (
    ProfileOut,
    ServiceRecordCreate,
    ServiceRecordOut,
    ServiceRecordUpdate,
    UserRole,
)

router = APIRouter(prefix="/api/v1/services", tags=["services"])


@router.get("", response_model=List[ServiceRecordOut])
async def list_services(
    machine_id: Optional[UUID] = Query(default=None),
    technician_id: Optional[UUID] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    user: ProfileOut = Depends(get_current_user),
):
    ws_id = ensure_workshop_id(user)
    items = await get_store().list_services(ws_id)

    if machine_id:
        items = [s for s in items if s.machine_id == machine_id]
    if technician_id:
        items = [s for s in items if s.technician_id == technician_id]
    if start_date:
        items = [s for s in items if s.service_date >= start_date]
    if end_date:
        items = [s for s in items if s.service_date <= end_date]

    return sorted(items, key=lambda x: x.service_date, reverse=True)


@router.post("", response_model=ServiceRecordOut, status_code=status.HTTP_201_CREATED)
async def create_service(
    body: ServiceRecordCreate,
    user: ProfileOut = Depends(require_roles(UserRole.ADMIN, UserRole.TECHNICIAN)),
):
    ws_id = ensure_workshop_id(user)
    store = get_store()
    machine = await store.get_machine(ws_id, str(body.machine_id))
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found in workshop.")

    payload = body.model_dump()
    if not payload.get("technician_id"):
        payload["technician_id"] = user.id
    if not payload.get("technician_name"):
        payload["technician_name"] = user.full_name
    return await store.create_service(ws_id, payload)


@router.put("/{service_id}", response_model=ServiceRecordOut)
async def update_service(
    service_id: UUID,
    body: ServiceRecordUpdate,
    user: ProfileOut = Depends(require_roles(UserRole.ADMIN, UserRole.TECHNICIAN)),
):
    ws_id = ensure_workshop_id(user)
    updated = await get_store().update_service(
        ws_id, str(service_id), body.model_dump(exclude_none=True)
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Service record not found.")
    return updated
