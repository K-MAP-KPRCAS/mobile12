from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from typing import Any, Dict, List, Optional
from uuid import UUID, uuid4
import hashlib

import httpx

from app.core.config import Settings, get_settings
from app.models.schemas import (
    BreakdownOut,
    BreakdownPriority,
    BreakdownStatus,
    MachineOut,
    MachineStatus,
    NotificationOut,
    NotificationType,
    ProfileOut,
    ServiceRecordOut,
    ServiceStatus,
    UserRole,
    WorkshopOut,
)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


class DataStore:
    """Unified store supporting Supabase PostgREST or local demo/test state."""

    def __init__(self, settings: Settings):
        self.settings = settings
        self.workshops: Dict[str, WorkshopOut] = {}
        self.profiles: Dict[str, ProfileOut] = {}
        self.passwords: Dict[str, str] = {}
        self.machines: Dict[str, MachineOut] = {}
        self.services: Dict[str, ServiceRecordOut] = {}
        self.breakdowns: Dict[str, BreakdownOut] = {}
        self.notifications: Dict[str, NotificationOut] = {}

        if settings.allow_demo_mode and not settings.is_supabase_configured:
            self._seed_demo_data()

    def _seed_demo_data(self) -> None:
        now = _now()
        today = date.today()
        ws_id = UUID("11111111-1111-1111-1111-111111111111")
        admin_id = UUID("22222222-2222-2222-2222-222222222221")
        tech_id = UUID("22222222-2222-2222-2222-222222222222")
        staff_id = UUID("22222222-2222-2222-2222-222222222223")

        self.workshops[str(ws_id)] = WorkshopOut(
            id=ws_id,
            name="Precision Metalworks & CNC",
            address="42 Industrial Estate, Phase II",
            phone="+1-555-0192",
            email="ops@precisionmetalworks.local",
            created_at=now,
            updated_at=now,
        )

        demo_users = [
            (admin_id, "Alex Mercer (Admin)", "admin@workshop.local", UserRole.ADMIN, "admin123"),
            (tech_id, "Samira Khan (Tech)", "tech@workshop.local", UserRole.TECHNICIAN, "tech123"),
            (staff_id, "Jordan Lee (Staff)", "staff@workshop.local", UserRole.STAFF, "staff123"),
        ]
        for uid, name, email, role, pwd in demo_users:
            self.profiles[str(uid)] = ProfileOut(
                id=uid,
                workshop_id=ws_id,
                full_name=name,
                email=email,
                phone="+1-555-0100",
                role=role,
                is_active=True,
                created_at=now,
                updated_at=now,
            )
            self.passwords[email.lower()] = _hash_password(pwd)

        m1_id = UUID("33333333-3333-3333-3333-333333333331")
        m2_id = UUID("33333333-3333-3333-3333-333333333332")
        m3_id = UUID("33333333-3333-3333-3333-333333333333")

        self.machines[str(m1_id)] = MachineOut(
            id=m1_id,
            workshop_id=ws_id,
            name="Haas VF-2 CNC Mill",
            code="CNC-001",
            category="CNC Milling",
            manufacturer="Haas",
            model="VF-2",
            serial_number="HS-88219",
            location="Bay A",
            status=MachineStatus.ACTIVE,
            service_interval_days=90,
            last_service_date=today - timedelta(days=95),
            next_service_date=today - timedelta(days=5),  # Overdue
            assigned_technician_id=tech_id,
            notes="Check spindle coolant pressure weekly.",
            created_at=now,
            updated_at=now,
        )
        self.machines[str(m2_id)] = MachineOut(
            id=m2_id,
            workshop_id=ws_id,
            name="Hydraulic Press 50T",
            code="PRS-002",
            category="Hydraulic Press",
            manufacturer="Enerpac",
            model="HP-50",
            serial_number="EN-44120",
            location="Bay B",
            status=MachineStatus.ACTIVE,
            service_interval_days=60,
            last_service_date=today - timedelta(days=60),
            next_service_date=today,  # Due today
            assigned_technician_id=tech_id,
            notes="Inspect seals and hydraulic oil level.",
            created_at=now,
            updated_at=now,
        )
        self.machines[str(m3_id)] = MachineOut(
            id=m3_id,
            workshop_id=ws_id,
            name="Atlas Copco Air Compressor",
            code="CMP-003",
            category="Compressor",
            manufacturer="Atlas Copco",
            model="GA-15",
            serial_number="AC-77103",
            location="Utility Room",
            status=MachineStatus.BREAKDOWN,
            service_interval_days=90,
            last_service_date=today - timedelta(days=30),
            next_service_date=today + timedelta(days=5),  # Upcoming
            assigned_technician_id=tech_id,
            notes="Pressure regulator valve under inspection.",
            created_at=now,
            updated_at=now,
        )

        s1_id = UUID("44444444-4444-4444-4444-444444444441")
        self.services[str(s1_id)] = ServiceRecordOut(
            id=s1_id,
            workshop_id=ws_id,
            machine_id=m1_id,
            technician_id=tech_id,
            technician_name="Samira Khan (Tech)",
            service_date=today - timedelta(days=95),
            next_service_date=today - timedelta(days=5),
            description="Spindle lubrication, filter replacement, and axis calibration.",
            parts_replaced="Coolant filter CF-12",
            cost=245.00,
            status=ServiceStatus.COMPLETED,
            created_at=now,
            updated_at=now,
        )

        b1_id = UUID("55555555-5555-5555-5555-555555555551")
        self.breakdowns[str(b1_id)] = BreakdownOut(
            id=b1_id,
            workshop_id=ws_id,
            machine_id=m3_id,
            reported_by=admin_id,
            assigned_technician_id=tech_id,
            title="Pressure drop on main manifold",
            description="Compressor fails to hold 8 bar under load; suspected valve leak.",
            priority=BreakdownPriority.HIGH,
            status=BreakdownStatus.IN_PROGRESS,
            reported_at=now - timedelta(hours=6),
            resolved_at=None,
            resolution_notes=None,
            repair_cost=180.00,
            created_at=now,
            updated_at=now,
        )

    async def _sb_request(
        self,
        method: str,
        table: str,
        params: Optional[dict] = None,
        json_body: Any = None,
        prefer: Optional[str] = None,
    ) -> Any:
        url = f"{self.settings.supabase_url.rstrip('/')}/rest/v1/{table}"
        headers = {
            "apikey": self.settings.supabase_service_role_key,
            "Authorization": f"Bearer {self.settings.supabase_service_role_key}",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.request(
                method, url, params=params, json=json_body, headers=headers
            )
            resp.raise_for_status()
            return resp.json() if resp.text else None

    # ---- Profiles & Workshops ----
    async def get_profile(self, user_id: str) -> Optional[ProfileOut]:
        if self.settings.is_supabase_configured:
            rows = await self._sb_request("GET", "profiles", params={"id": f"eq.{user_id}"})
            return ProfileOut(**rows[0]) if rows else None
        return self.profiles.get(str(user_id))

    async def find_profile_by_email(self, email: str) -> Optional[ProfileOut]:
        email_l = email.strip().lower()
        for p in self.profiles.values():
            if p.email.lower() == email_l:
                return p
        return None

    async def verify_demo_credentials(self, email: str, password: str) -> Optional[ProfileOut]:
        email_l = email.strip().lower()
        expected = self.passwords.get(email_l)
        if not expected or expected != _hash_password(password):
            return None
        return await self.find_profile_by_email(email_l)

    async def register_demo_user(
        self,
        email: str,
        password: str,
        full_name: str,
        role: UserRole,
        workshop_name: Optional[str],
        phone: Optional[str],
    ) -> ProfileOut:
        now = _now()
        ws_id = next(iter(self.workshops.values())).id if self.workshops else uuid4()
        if workshop_name and role == UserRole.ADMIN:
            ws_id = uuid4()
            self.workshops[str(ws_id)] = WorkshopOut(
                id=ws_id,
                name=workshop_name,
                created_at=now,
                updated_at=now,
            )
        uid = uuid4()
        profile = ProfileOut(
            id=uid,
            workshop_id=ws_id,
            full_name=full_name,
            email=email.strip().lower(),
            phone=phone,
            role=role,
            is_active=True,
            created_at=now,
            updated_at=now,
        )
        self.profiles[str(uid)] = profile
        self.passwords[email.strip().lower()] = _hash_password(password)
        return profile

    async def get_workshop(self, workshop_id: str) -> Optional[WorkshopOut]:
        if self.settings.is_supabase_configured:
            rows = await self._sb_request("GET", "workshops", params={"id": f"eq.{workshop_id}"})
            return WorkshopOut(**rows[0]) if rows else None
        return self.workshops.get(str(workshop_id))

    async def update_workshop(self, workshop_id: str, data: dict) -> Optional[WorkshopOut]:
        data["updated_at"] = _now().isoformat()
        if self.settings.is_supabase_configured:
            rows = await self._sb_request(
                "PATCH",
                "workshops",
                params={"id": f"eq.{workshop_id}"},
                json_body=data,
                prefer="return=representation",
            )
            return WorkshopOut(**rows[0]) if rows else None
        ws = self.workshops.get(str(workshop_id))
        if not ws:
            return None
        updated = ws.model_copy(update={k: v for k, v in data.items() if k != "updated_at"})
        updated = updated.model_copy(update={"updated_at": _now()})
        self.workshops[str(workshop_id)] = updated
        return updated

    async def list_workshop_members(self, workshop_id: str) -> List[ProfileOut]:
        if self.settings.is_supabase_configured:
            rows = await self._sb_request(
                "GET", "profiles", params={"workshop_id": f"eq.{workshop_id}"}
            )
            return [ProfileOut(**r) for r in rows]
        return [p for p in self.profiles.values() if str(p.workshop_id) == str(workshop_id)]

    async def update_profile(self, user_id: str, data: dict) -> Optional[ProfileOut]:
        if self.settings.is_supabase_configured:
            data["updated_at"] = _now().isoformat()
            rows = await self._sb_request(
                "PATCH",
                "profiles",
                params={"id": f"eq.{user_id}"},
                json_body=data,
                prefer="return=representation",
            )
            return ProfileOut(**rows[0]) if rows else None
        p = self.profiles.get(str(user_id))
        if not p:
            return None
        updated = p.model_copy(update={**data, "updated_at": _now()})
        self.profiles[str(user_id)] = updated
        return updated

    # ---- Machines ----
    async def list_machines(self, workshop_id: str) -> List[MachineOut]:
        if self.settings.is_supabase_configured:
            rows = await self._sb_request(
                "GET",
                "machines",
                params={"workshop_id": f"eq.{workshop_id}", "order": "created_at.desc"},
            )
            return [MachineOut(**r) for r in rows]
        return [m for m in self.machines.values() if str(m.workshop_id) == str(workshop_id)]

    async def get_machine(self, workshop_id: str, machine_id: str) -> Optional[MachineOut]:
        if self.settings.is_supabase_configured:
            rows = await self._sb_request(
                "GET",
                "machines",
                params={"id": f"eq.{machine_id}", "workshop_id": f"eq.{workshop_id}"},
            )
            return MachineOut(**rows[0]) if rows else None
        m = self.machines.get(str(machine_id))
        return m if m and str(m.workshop_id) == str(workshop_id) else None

    async def create_machine(self, workshop_id: str, payload: dict) -> MachineOut:
        now = _now()
        payload = {**payload, "workshop_id": workshop_id}
        if not payload.get("next_service_date") and payload.get("last_service_date"):
            last_d = payload["last_service_date"]
            if isinstance(last_d, str):
                last_d = date.fromisoformat(last_d)
            payload["next_service_date"] = last_d + timedelta(
                days=int(payload.get("service_interval_days", 90))
            )
        if self.settings.is_supabase_configured:
            serializable = {
                k: (v.isoformat() if isinstance(v, (date, datetime, UUID)) else v)
                for k, v in payload.items()
                if v is not None
            }
            rows = await self._sb_request(
                "POST", "machines", json_body=serializable, prefer="return=representation"
            )
            return MachineOut(**rows[0])
        mid = UUID(str(payload.get("id"))) if payload.get("id") else uuid4()
        machine = MachineOut(
            id=mid,
            workshop_id=UUID(workshop_id),
            name=payload["name"],
            code=payload["code"],
            category=payload.get("category", "General"),
            manufacturer=payload.get("manufacturer"),
            model=payload.get("model"),
            serial_number=payload.get("serial_number"),
            location=payload.get("location"),
            status=MachineStatus(payload.get("status", "active")),
            service_interval_days=int(payload.get("service_interval_days", 90)),
            last_service_date=payload.get("last_service_date"),
            next_service_date=payload.get("next_service_date"),
            assigned_technician_id=payload.get("assigned_technician_id"),
            notes=payload.get("notes"),
            created_at=now,
            updated_at=now,
        )
        self.machines[str(mid)] = machine
        return machine

    async def update_machine(
        self, workshop_id: str, machine_id: str, payload: dict
    ) -> Optional[MachineOut]:
        if self.settings.is_supabase_configured:
            serializable = {
                k: (v.isoformat() if isinstance(v, (date, datetime, UUID)) else v)
                for k, v in payload.items()
                if v is not None
            }
            serializable["updated_at"] = _now().isoformat()
            rows = await self._sb_request(
                "PATCH",
                "machines",
                params={"id": f"eq.{machine_id}", "workshop_id": f"eq.{workshop_id}"},
                json_body=serializable,
                prefer="return=representation",
            )
            return MachineOut(**rows[0]) if rows else None
        existing = await self.get_machine(workshop_id, machine_id)
        if not existing:
            return None
        updated = existing.model_copy(update={**payload, "updated_at": _now()})
        self.machines[str(machine_id)] = updated
        return updated

    # ---- Service Records ----
    async def list_services(self, workshop_id: str) -> List[ServiceRecordOut]:
        if self.settings.is_supabase_configured:
            rows = await self._sb_request(
                "GET",
                "service_records",
                params={"workshop_id": f"eq.{workshop_id}", "order": "service_date.desc"},
            )
            return [ServiceRecordOut(**r) for r in rows]
        return [s for s in self.services.values() if str(s.workshop_id) == str(workshop_id)]

    async def create_service(self, workshop_id: str, payload: dict) -> ServiceRecordOut:
        now = _now()
        machine = await self.get_machine(workshop_id, str(payload["machine_id"]))
        next_date = payload.get("next_service_date")
        if not next_date and machine:
            sd = payload["service_date"]
            if isinstance(sd, str):
                sd = date.fromisoformat(sd)
            next_date = sd + timedelta(days=machine.service_interval_days)

        if self.settings.is_supabase_configured:
            body = {
                **payload,
                "workshop_id": workshop_id,
                "next_service_date": next_date,
            }
            serializable = {
                k: (v.isoformat() if isinstance(v, (date, datetime, UUID)) else float(v) if k == "cost" else v)
                for k, v in body.items()
                if v is not None
            }
            rows = await self._sb_request(
                "POST",
                "service_records",
                json_body=serializable,
                prefer="return=representation",
            )
            created = ServiceRecordOut(**rows[0])
        else:
            sid = UUID(str(payload.get("id"))) if payload.get("id") else uuid4()
            created = ServiceRecordOut(
                id=sid,
                workshop_id=UUID(workshop_id),
                machine_id=UUID(str(payload["machine_id"])),
                technician_id=payload.get("technician_id"),
                technician_name=payload.get("technician_name"),
                service_date=payload["service_date"],
                next_service_date=next_date,
                description=payload["description"],
                parts_replaced=payload.get("parts_replaced"),
                cost=float(payload.get("cost", 0)),
                status=ServiceStatus(payload.get("status", "completed")),
                created_at=now,
                updated_at=now,
            )
            self.services[str(sid)] = created

        if machine and created.status == ServiceStatus.COMPLETED:
            await self.update_machine(
                workshop_id,
                str(machine.id),
                {
                    "last_service_date": created.service_date,
                    "next_service_date": created.next_service_date,
                    "status": MachineStatus.ACTIVE,
                },
            )
        return created

    async def update_service(
        self, workshop_id: str, service_id: str, payload: dict
    ) -> Optional[ServiceRecordOut]:
        if self.settings.is_supabase_configured:
            serializable = {
                k: (v.isoformat() if isinstance(v, (date, datetime, UUID)) else float(v) if k == "cost" else v)
                for k, v in payload.items()
                if v is not None
            }
            serializable["updated_at"] = _now().isoformat()
            rows = await self._sb_request(
                "PATCH",
                "service_records",
                params={"id": f"eq.{service_id}", "workshop_id": f"eq.{workshop_id}"},
                json_body=serializable,
                prefer="return=representation",
            )
            return ServiceRecordOut(**rows[0]) if rows else None
        existing = self.services.get(str(service_id))
        if not existing or str(existing.workshop_id) != str(workshop_id):
            return None
        clean = {k: (float(v) if k == "cost" and v is not None else v) for k, v in payload.items()}
        updated = existing.model_copy(update={**clean, "updated_at": _now()})
        self.services[str(service_id)] = updated
        return updated

    # ---- Breakdowns ----
    async def list_breakdowns(self, workshop_id: str) -> List[BreakdownOut]:
        if self.settings.is_supabase_configured:
            rows = await self._sb_request(
                "GET",
                "breakdowns",
                params={"workshop_id": f"eq.{workshop_id}", "order": "reported_at.desc"},
            )
            return [BreakdownOut(**r) for r in rows]
        return [b for b in self.breakdowns.values() if str(b.workshop_id) == str(workshop_id)]

    async def create_breakdown(
        self, workshop_id: str, reported_by: str, payload: dict
    ) -> BreakdownOut:
        now = _now()
        if self.settings.is_supabase_configured:
            body = {**payload, "workshop_id": workshop_id, "reported_by": reported_by}
            serializable = {
                k: (v.isoformat() if isinstance(v, (date, datetime, UUID)) else v)
                for k, v in body.items()
                if v is not None
            }
            rows = await self._sb_request(
                "POST", "breakdowns", json_body=serializable, prefer="return=representation"
            )
            created = BreakdownOut(**rows[0])
        else:
            bid = UUID(str(payload.get("id"))) if payload.get("id") else uuid4()
            created = BreakdownOut(
                id=bid,
                workshop_id=UUID(workshop_id),
                machine_id=UUID(str(payload["machine_id"])),
                reported_by=UUID(reported_by),
                assigned_technician_id=payload.get("assigned_technician_id"),
                title=payload["title"],
                description=payload["description"],
                priority=BreakdownPriority(payload.get("priority", "medium")),
                status=BreakdownStatus.OPEN,
                reported_at=now,
                resolved_at=None,
                resolution_notes=None,
                repair_cost=0.0,
                created_at=now,
                updated_at=now,
            )
            self.breakdowns[str(bid)] = created

        await self.update_machine(
            workshop_id, str(created.machine_id), {"status": MachineStatus.BREAKDOWN}
        )
        return created

    async def update_breakdown(
        self, workshop_id: str, breakdown_id: str, payload: dict
    ) -> Optional[BreakdownOut]:
        now = _now()
        if payload.get("status") == BreakdownStatus.RESOLVED and "resolved_at" not in payload:
            payload["resolved_at"] = now

        if self.settings.is_supabase_configured:
            serializable = {
                k: (v.isoformat() if isinstance(v, (date, datetime, UUID)) else float(v) if k == "repair_cost" else v)
                for k, v in payload.items()
                if v is not None
            }
            serializable["updated_at"] = now.isoformat()
            rows = await self._sb_request(
                "PATCH",
                "breakdowns",
                params={"id": f"eq.{breakdown_id}", "workshop_id": f"eq.{workshop_id}"},
                json_body=serializable,
                prefer="return=representation",
            )
            updated = BreakdownOut(**rows[0]) if rows else None
        else:
            existing = self.breakdowns.get(str(breakdown_id))
            if not existing or str(existing.workshop_id) != str(workshop_id):
                return None
            clean = {
                k: (float(v) if k == "repair_cost" and v is not None else v)
                for k, v in payload.items()
            }
            updated = existing.model_copy(update={**clean, "updated_at": now})
            self.breakdowns[str(breakdown_id)] = updated

        if updated and updated.status == BreakdownStatus.RESOLVED:
            await self.update_machine(
                workshop_id, str(updated.machine_id), {"status": MachineStatus.ACTIVE}
            )
        return updated

    # ---- Notifications ----
    async def list_notifications(self, workshop_id: str) -> List[NotificationOut]:
        machines = await self.list_machines(workshop_id)
        breakdowns = await self.list_breakdowns(workshop_id)
        today = date.today()
        generated: List[NotificationOut] = []

        for m in machines:
            if m.status == MachineStatus.INACTIVE or not m.next_service_date:
                continue
            diff = (m.next_service_date - today).days
            if diff < 0:
                generated.append(
                    NotificationOut(
                        id=uuid4(),
                        workshop_id=m.workshop_id,
                        machine_id=m.id,
                        type=NotificationType.OVERDUE,
                        title=f"Overdue Service: {m.name}",
                        message=f"Service was due {abs(diff)} day(s) ago ({m.next_service_date}).",
                        due_date=m.next_service_date,
                        is_read=False,
                        created_at=_now(),
                    )
                )
            elif diff == 0:
                generated.append(
                    NotificationOut(
                        id=uuid4(),
                        workshop_id=m.workshop_id,
                        machine_id=m.id,
                        type=NotificationType.DUE_TODAY,
                        title=f"Service Due Today: {m.name}",
                        message=f"Scheduled maintenance is due today for {m.code}.",
                        due_date=m.next_service_date,
                        is_read=False,
                        created_at=_now(),
                    )
                )
            elif diff <= 7:
                generated.append(
                    NotificationOut(
                        id=uuid4(),
                        workshop_id=m.workshop_id,
                        machine_id=m.id,
                        type=NotificationType.UPCOMING_SERVICE,
                        title=f"Upcoming Service: {m.name}",
                        message=f"Scheduled in {diff} day(s) on {m.next_service_date}.",
                        due_date=m.next_service_date,
                        is_read=False,
                        created_at=_now(),
                    )
                )

        for b in breakdowns:
            if b.status != BreakdownStatus.RESOLVED:
                generated.append(
                    NotificationOut(
                        id=uuid4(),
                        workshop_id=b.workshop_id,
                        machine_id=b.machine_id,
                        type=NotificationType.BREAKDOWN_ALERT,
                        title=f"Breakdown Alert: {b.title}",
                        message=f"Priority: {b.priority.value.upper()} • Status: {b.status.value}",
                        due_date=None,
                        is_read=False,
                        created_at=b.reported_at,
                    )
                )
        return generated


@lru_cache
def get_store() -> DataStore:
    return DataStore(get_settings())
