export type UserRole = 'admin' | 'technician' | 'staff';

export type MachineStatus = 'active' | 'maintenance' | 'breakdown' | 'inactive';

export type ServiceStatus = 'completed' | 'scheduled';

export type BreakdownPriority = 'low' | 'medium' | 'high' | 'critical';

export type BreakdownStatus = 'open' | 'in_progress' | 'resolved';

export type NotificationType =
  | 'upcoming_service'
  | 'due_today'
  | 'overdue'
  | 'breakdown_alert';

export interface Workshop {
  id: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  workshop_id?: string | null;
  full_name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Machine {
  id: string;
  workshop_id: string;
  name: string;
  code: string;
  category: string;
  manufacturer?: string | null;
  model?: string | null;
  serial_number?: string | null;
  location?: string | null;
  status: MachineStatus;
  service_interval_days: number;
  last_service_date?: string | null;
  next_service_date?: string | null;
  assigned_technician_id?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceRecord {
  id: string;
  workshop_id: string;
  machine_id: string;
  technician_id?: string | null;
  technician_name?: string | null;
  service_date: string;
  next_service_date?: string | null;
  description: string;
  parts_replaced?: string | null;
  cost: number;
  status: ServiceStatus;
  created_at: string;
  updated_at: string;
}

export interface Breakdown {
  id: string;
  workshop_id: string;
  machine_id: string;
  reported_by?: string | null;
  assigned_technician_id?: string | null;
  title: string;
  description: string;
  priority: BreakdownPriority;
  status: BreakdownStatus;
  reported_at: string;
  resolved_at?: string | null;
  resolution_notes?: string | null;
  repair_cost: number;
  created_at: string;
  updated_at: string;
}

export interface AppNotification {
  id: string;
  workshop_id: string;
  user_id?: string | null;
  machine_id?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  due_date?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface DashboardSummary {
  total_machines: number;
  active_machines: number;
  maintenance_machines: number;
  breakdown_machines: number;
  upcoming_services_count: number;
  due_today_count: number;
  overdue_services_count: number;
  open_breakdowns_count: number;
  upcoming_services: Machine[];
  overdue_services: Machine[];
  active_breakdowns: Breakdown[];
  recent_activities: Array<{
    id: string;
    type: 'service' | 'breakdown' | 'machine';
    title: string;
    subtitle: string;
    timestamp: string;
  }>;
}

export interface AnalyticsReport {
  total_service_cost: number;
  total_repair_cost: number;
  total_maintenance_expense: number;
  total_services_completed: number;
  total_breakdowns: number;
  resolved_breakdowns: number;
  open_breakdowns: number;
  machine_availability_pct: number;
  monthly_expenses: Array<{
    month: string;
    service_cost: number;
    repair_cost: number;
  }>;
  breakdowns_by_priority: Record<BreakdownPriority, number>;
  top_cost_machines: Array<{
    machine_id: string;
    machine_name: string;
    total_cost: number;
  }>;
}

export interface SyncQueueItem {
  client_op_id: string;
  entity_type: 'machines' | 'service_records' | 'breakdowns';
  entity_id: string;
  operation: 'upsert' | 'delete';
  payload: Record<string, unknown>;
  client_updated_at: string;
  status: 'pending' | 'syncing' | 'failed' | 'conflict';
  retry_count: number;
  last_error?: string | null;
}
