from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class UserRole(str, Enum):
    ADMIN = "admin"
    TECHNICIAN = "technician"
    STAFF = "staff"


class MachineStatus(str, Enum):
    ACTIVE = "active"
    MAINTENANCE = "maintenance"
    BREAKDOWN = "breakdown"
    INACTIVE = "inactive"


class ServiceStatus(str, Enum):
    COMPLETED = "completed"
    SCHEDULED = "scheduled"


class BreakdownPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class BreakdownStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"


class NotificationType(str, Enum):
    UPCOMING_SERVICE = "upcoming_service"
    DUE_TODAY = "due_today"
    OVERDUE = "overdue"
    BREAKDOWN_ALERT = "breakdown_alert"


class WorkshopBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None


class WorkshopOut(WorkshopBase):
    id: UUID
    created_at: datetime
    updated_at: datetime


class ProfileOut(BaseModel):
    id: UUID
    workshop_id: Optional[UUID] = None
    full_name: str
    email: str
    phone: Optional[str] = None
    role: UserRole
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone: Optional[str] = None


class RoleUpdateRequest(BaseModel):
    role: UserRole
    is_active: Optional[bool] = None


class RegisterRequest(BaseModel):
    email: str
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=2, max_length=120)
    workshop_name: Optional[str] = None
    role: UserRole = UserRole.ADMIN
    phone: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str


class MachineCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    code: str = Field(min_length=1, max_length=50)
    category: str = Field(default="General", max_length=80)
    manufacturer: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    location: Optional[str] = None
    status: MachineStatus = MachineStatus.ACTIVE
    service_interval_days: int = Field(default=90, gt=0, le=3650)
    last_service_date: Optional[date] = None
    next_service_date: Optional[date] = None
    assigned_technician_id: Optional[UUID] = None
    notes: Optional[str] = None


class MachineUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    code: Optional[str] = Field(default=None, min_length=1, max_length=50)
    category: Optional[str] = None
    manufacturer: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    location: Optional[str] = None
    status: Optional[MachineStatus] = None
    service_interval_days: Optional[int] = Field(default=None, gt=0, le=3650)
    last_service_date: Optional[date] = None
    next_service_date: Optional[date] = None
    assigned_technician_id: Optional[UUID] = None
    notes: Optional[str] = None


class MachineOut(BaseModel):
    id: UUID
    workshop_id: UUID
    name: str
    code: str
    category: str
    manufacturer: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    location: Optional[str] = None
    status: MachineStatus
    service_interval_days: int
    last_service_date: Optional[date] = None
    next_service_date: Optional[date] = None
    assigned_technician_id: Optional[UUID] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ServiceRecordCreate(BaseModel):
    machine_id: UUID
    technician_id: Optional[UUID] = None
    technician_name: Optional[str] = None
    service_date: date
    next_service_date: Optional[date] = None
    description: str = Field(min_length=3)
    parts_replaced: Optional[str] = None
    cost: Decimal = Field(default=Decimal("0.00"), ge=0)
    status: ServiceStatus = ServiceStatus.COMPLETED


class ServiceRecordUpdate(BaseModel):
    technician_id: Optional[UUID] = None
    technician_name: Optional[str] = None
    service_date: Optional[date] = None
    next_service_date: Optional[date] = None
    description: Optional[str] = Field(default=None, min_length=3)
    parts_replaced: Optional[str] = None
    cost: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[ServiceStatus] = None


class ServiceRecordOut(BaseModel):
    id: UUID
    workshop_id: UUID
    machine_id: UUID
    technician_id: Optional[UUID] = None
    technician_name: Optional[str] = None
    service_date: date
    next_service_date: Optional[date] = None
    description: str
    parts_replaced: Optional[str] = None
    cost: float
    status: ServiceStatus
    created_at: datetime
    updated_at: datetime


class BreakdownCreate(BaseModel):
    machine_id: UUID
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=3)
    priority: BreakdownPriority = BreakdownPriority.MEDIUM
    assigned_technician_id: Optional[UUID] = None


class BreakdownUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=150)
    description: Optional[str] = None
    priority: Optional[BreakdownPriority] = None
    status: Optional[BreakdownStatus] = None
    assigned_technician_id: Optional[UUID] = None
    resolution_notes: Optional[str] = None
    repair_cost: Optional[Decimal] = Field(default=None, ge=0)


class BreakdownOut(BaseModel):
    id: UUID
    workshop_id: UUID
    machine_id: UUID
    reported_by: Optional[UUID] = None
    assigned_technician_id: Optional[UUID] = None
    title: str
    description: str
    priority: BreakdownPriority
    status: BreakdownStatus
    reported_at: datetime
    resolved_at: Optional[datetime] = None
    resolution_notes: Optional[str] = None
    repair_cost: float
    created_at: datetime
    updated_at: datetime


class NotificationOut(BaseModel):
    id: UUID
    workshop_id: UUID
    user_id: Optional[UUID] = None
    machine_id: Optional[UUID] = None
    type: NotificationType
    title: str
    message: str
    due_date: Optional[date] = None
    is_read: bool
    created_at: datetime


class SyncOperationItem(BaseModel):
    client_op_id: str
    entity_type: str  # machines | service_records | breakdowns
    entity_id: UUID
    operation: str  # upsert | delete
    payload: dict
    client_updated_at: datetime


class SyncBatchRequest(BaseModel):
    operations: List[SyncOperationItem]


class SyncConflict(BaseModel):
    client_op_id: str
    entity_type: str
    entity_id: UUID
    reason: str
    server_updated_at: datetime


class SyncBatchResponse(BaseModel):
    applied_ids: List[str]
    conflicts: List[SyncConflict]
    server_timestamp: datetime
