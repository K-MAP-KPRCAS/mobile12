import { BreakdownPriority, BreakdownStatus, MachineStatus, UserRole } from '../types/models';

export const Permissions = {
  canManageMachines: (role?: UserRole) => role === 'admin',
  canRecordService: (role?: UserRole) => role === 'admin' || role === 'technician',
  canManageBreakdowns: (role?: UserRole) => role === 'admin' || role === 'technician',
  canViewReports: (role?: UserRole) => role === 'admin',
  canManageWorkshop: (role?: UserRole) => role === 'admin',
};

export function formatCurrency(amount: number): string {
  return `$${Number(amount || 0).toFixed(2)}`;
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return 'Not scheduled';
  return dateStr.slice(0, 10);
}

export function daysUntil(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr.slice(0, 10) + 'T00:00:00');
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function machineStatusTone(status: MachineStatus) {
  switch (status) {
    case 'active':
      return 'success' as const;
    case 'maintenance':
      return 'warning' as const;
    case 'breakdown':
      return 'danger' as const;
    default:
      return 'neutral' as const;
  }
}

export function priorityTone(priority: BreakdownPriority) {
  switch (priority) {
    case 'critical':
    case 'high':
      return 'danger' as const;
    case 'medium':
      return 'warning' as const;
    default:
      return 'info' as const;
  }
}

export function breakdownStatusTone(status: BreakdownStatus) {
  switch (status) {
    case 'resolved':
      return 'success' as const;
    case 'in_progress':
      return 'warning' as const;
    default:
      return 'danger' as const;
  }
}

export function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
