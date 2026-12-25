import { Platform } from 'react-native';
import {
  AnalyticsReport,
  AppNotification,
  Breakdown,
  DashboardSummary,
  Machine,
  ServiceRecord,
  SyncQueueItem,
  UserProfile,
  UserRole,
  Workshop,
} from '../types/models';

const DEFAULT_API_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL;

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const err = await res.json();
        if (err?.detail) detail = String(err.detail);
      } catch {
        // ignore parse error
      }
      throw new Error(detail);
    }

    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
  }

  loginDemo(email: string, password: string) {
    return this.request<{ access_token: string; user: UserProfile }>(
      '/api/v1/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );
  }

  registerDemo(payload: {
    email: string;
    password: string;
    full_name: string;
    workshop_name?: string;
    role: UserRole;
    phone?: string;
  }) {
    return this.request<{ access_token: string; user: UserProfile }>(
      '/api/v1/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  }

  getMe() {
    return this.request<UserProfile>('/api/v1/auth/me');
  }

  updateMe(payload: { full_name?: string; phone?: string }) {
    return this.request<UserProfile>('/api/v1/auth/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  getWorkshop() {
    return this.request<Workshop>('/api/v1/workshops/current');
  }

  updateWorkshop(payload: Partial<Workshop>) {
    return this.request<Workshop>('/api/v1/workshops/current', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  listMembers() {
    return this.request<UserProfile[]>('/api/v1/workshops/members');
  }

  updateMemberRole(userId: string, role: UserRole, is_active?: boolean) {
    return this.request<UserProfile>(`/api/v1/workshops/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role, is_active }),
    });
  }

  getDashboardSummary() {
    return this.request<DashboardSummary>('/api/v1/dashboard/summary');
  }

  listMachines(params?: { search?: string; status?: string }) {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<Machine[]>(`/api/v1/machines${suffix}`);
  }

  getMachine(id: string) {
    return this.request<Machine>(`/api/v1/machines/${id}`);
  }

  createMachine(payload: Partial<Machine>) {
    return this.request<Machine>('/api/v1/machines', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateMachine(id: string, payload: Partial<Machine>) {
    return this.request<Machine>(`/api/v1/machines/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  deactivateMachine(id: string) {
    return this.request<Machine>(`/api/v1/machines/${id}/deactivate`, {
      method: 'POST',
    });
  }

  listServices(params?: { machine_id?: string; technician_id?: string }) {
    const qs = new URLSearchParams();
    if (params?.machine_id) qs.set('machine_id', params.machine_id);
    if (params?.technician_id) qs.set('technician_id', params.technician_id);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<ServiceRecord[]>(`/api/v1/services${suffix}`);
  }

  createService(payload: Partial<ServiceRecord>) {
    return this.request<ServiceRecord>('/api/v1/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  listBreakdowns(params?: { machine_id?: string; status?: string }) {
    const qs = new URLSearchParams();
    if (params?.machine_id) qs.set('machine_id', params.machine_id);
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.request<Breakdown[]>(`/api/v1/breakdowns${suffix}`);
  }

  createBreakdown(payload: Partial<Breakdown>) {
    return this.request<Breakdown>('/api/v1/breakdowns', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateBreakdown(id: string, payload: Partial<Breakdown>) {
    return this.request<Breakdown>(`/api/v1/breakdowns/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  listNotifications() {
    return this.request<AppNotification[]>('/api/v1/notifications');
  }

  getAnalytics() {
    return this.request<AnalyticsReport>('/api/v1/reports/analytics');
  }

  syncBatch(operations: SyncQueueItem[]) {
    return this.request<{
      applied_ids: string[];
      conflicts: Array<{ client_op_id: string; reason: string }>;
      server_timestamp: string;
    }>('/api/v1/sync/batch', {
      method: 'POST',
      body: JSON.stringify({
        operations: operations.map((op) => ({
          client_op_id: op.client_op_id,
          entity_type: op.entity_type,
          entity_id: op.entity_id,
          operation: op.operation,
          payload: op.payload,
          client_updated_at: op.client_updated_at,
        })),
      }),
    });
  }
}

export const api = new ApiClient();
