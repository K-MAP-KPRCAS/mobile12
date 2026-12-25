from typing import List

from fastapi import APIRouter, Depends

from app.core.security import ensure_workshop_id, get_current_user
from app.core.store import get_store
from app.models.schemas import NotificationOut, ProfileOut

router = APIRouter(prefix="/api/v1/notifications", tags=["notifications"])


@router.get("", response_model=List[NotificationOut])
async def list_notifications(user: ProfileOut = Depends(get_current_user)):
    ws_id = ensure_workshop_id(user)
    return await get_store().list_notifications(ws_id)
