from datetime import datetime, timezone
from fastapi import APIRouter, Depends

from app.core.security import ensure_workshop_id, get_current_user
from app.core.store import get_store
from app.models.schemas import (
    ProfileOut,
    SyncBatchRequest,
    SyncBatchResponse,
    SyncConflict,
    UserRole,
)

router = APIRouter(prefix="/api/v1/sync", tags=["sync"])


@router.post("/batch", response_model=SyncBatchResponse)
async def batch_sync(
    body: SyncBatchRequest,
    user: ProfileOut = Depends(get_current_user),
):
    ws_id = ensure_workshop_id(user)
    store = get_store()
    applied_ids = []
    conflicts = []

    for op in body.operations:
        if op.entity_type == "machines":
            if user.role != UserRole.ADMIN:
                conflicts.append(
                    SyncConflict(
                        client_op_id=op.client_op_id,
                        entity_type=op.entity_type,
                        entity_id=op.entity_id,
                        reason="Only admins can modify machines.",
                        server_updated_at=datetime.now(timezone.utc),
                    )
                )
                continue
            existing = await store.get_machine(ws_id, str(op.entity_id))
            if existing and existing.updated_at > op.client_updated_at:
                conflicts.append(
                    SyncConflict(
                        client_op_id=op.client_op_id,
                        entity_type=op.entity_type,
                        entity_id=op.entity_id,
                        reason="Server has a newer version of this machine.",
                        server_updated_at=existing.updated_at,
                    )
                )
                continue
            if existing:
                await store.update_machine(ws_id, str(op.entity_id), op.payload)
            else:
                await store.create_machine(ws_id, {**op.payload, "id": str(op.entity_id)})
            applied_ids.append(op.client_op_id)

        elif op.entity_type == "service_records":
            if user.role not in (UserRole.ADMIN, UserRole.TECHNICIAN):
                conflicts.append(
                    SyncConflict(
                        client_op_id=op.client_op_id,
                        entity_type=op.entity_type,
                        entity_id=op.entity_id,
                        reason="Role not permitted to modify service records.",
                        server_updated_at=datetime.now(timezone.utc),
                    )
                )
                continue
            await store.create_service(ws_id, {**op.payload, "id": str(op.entity_id)})
            applied_ids.append(op.client_op_id)

        elif op.entity_type == "breakdowns":
            if user.role not in (UserRole.ADMIN, UserRole.TECHNICIAN):
                conflicts.append(
                    SyncConflict(
                        client_op_id=op.client_op_id,
                        entity_type=op.entity_type,
                        entity_id=op.entity_id,
                        reason="Role not permitted to modify breakdowns.",
                        server_updated_at=datetime.now(timezone.utc),
                    )
                )
                continue
            await store.create_breakdown(
                ws_id, str(user.id), {**op.payload, "id": str(op.entity_id)}
            )
            applied_ids.append(op.client_op_id)

    return SyncBatchResponse(
        applied_ids=applied_ids,
        conflicts=conflicts,
        server_timestamp=datetime.now(timezone.utc),
    )
