from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.core.security import ensure_workshop_id, get_current_user, require_roles
from app.core.store import get_store
from app.models.schemas import (
    ProfileOut,
    RoleUpdateRequest,
    UserRole,
    WorkshopBase,
    WorkshopOut,
)

router = APIRouter(prefix="/api/v1/workshops", tags=["workshops"])


@router.get("/current", response_model=WorkshopOut)
async def get_current_workshop(user: ProfileOut = Depends(get_current_user)):
    ws_id = ensure_workshop_id(user)
    ws = await get_store().get_workshop(ws_id)
    if not ws:
        raise HTTPException(status_code=404, detail="Workshop not found.")
    return ws


@router.put("/current", response_model=WorkshopOut)
async def update_current_workshop(
    body: WorkshopBase,
    user: ProfileOut = Depends(require_roles(UserRole.ADMIN)),
):
    ws_id = ensure_workshop_id(user)
    ws = await get_store().update_workshop(ws_id, body.model_dump(exclude_none=True))
    if not ws:
        raise HTTPException(status_code=404, detail="Workshop not found.")
    return ws


@router.get("/members", response_model=List[ProfileOut])
async def list_members(user: ProfileOut = Depends(get_current_user)):
    ws_id = ensure_workshop_id(user)
    return await get_store().list_workshop_members(ws_id)


@router.patch("/users/{user_id}/role", response_model=ProfileOut)
async def update_member_role(
    user_id: UUID,
    body: RoleUpdateRequest,
    admin: ProfileOut = Depends(require_roles(UserRole.ADMIN)),
):
    ws_id = ensure_workshop_id(admin)
    store = get_store()
    target = await store.get_profile(str(user_id))
    if not target or str(target.workshop_id) != ws_id:
        raise HTTPException(status_code=404, detail="Workshop member not found.")
    updated = await store.update_profile(
        str(user_id), body.model_dump(exclude_none=True)
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Member update failed.")
    return updated
