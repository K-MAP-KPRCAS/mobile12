# Workshop Maintenance Tracker — Architecture & Implementation Plan

## 1. Overview
**Application Name:** Workshop Maintenance Tracker  
**Domain:** Business / Industrial Maintenance  
**Goal:** Help small workshops track machine information, servicing history, scheduled maintenance reminders, and breakdown reports with offline-first SQLite support and role-based access control.

---

## 2. Folder Structure

```text
Common-Template/
├── Source-Code/
│   ├── mobile/                  # React Native + Expo + TypeScript
│   │   ├── assets/
│   │   ├── src/
│   │   │   ├── components/      # Reusable UI components
│   │   │   ├── db/              # SQLite offline store & sync queue
│   │   │   ├── navigation/      # Auth & Main Tab + Stack navigators
│   │   │   ├── screens/         # Feature screens
│   │   │   ├── services/        # API client, Supabase Auth, Notifications, Sync
│   │   │   ├── store/           # AuthContext, NetworkContext, SyncContext
│   │   │   ├── theme/           # Colors, Typography, Spacing, Radii
│   │   │   ├── types/           # TypeScript domain models
│   │   │   └── utils/           # Role permissions, date & currency helpers
│   │   ├── app.json
│   │   ├── eas.json
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── backend/                 # Python FastAPI REST API
│   │   ├── app/
│   │   │   ├── core/            # Config, JWT security, Supabase HTTP/DB client
│   │   │   ├── models/          # Pydantic v2 schemas
│   │   │   ├── routers/         # Domain routers + /health + /sync
│   │   │   └── main.py
│   │   ├── tests/               # Pytest unit & integration tests
│   │   └── requirements.txt
│   └── supabase/
│       └── migrations/          # PostgreSQL DDL & Row Level Security policies
├── apk/                         # Built APK/AAB artifacts
├── assets/screenshots/          # Mobile preview screenshots
└── setup/                       # Template Commit-Agent & keylogger tools
```

---

## 3. User Roles & Permissions

| Capability | Admin | Technician | Staff |
|---|---|---|---|
| Manage workshop info | Yes | No | No |
| Manage technicians / roles | Yes | No | No |
| Add / edit / deactivate machines | Yes | No | No |
| View machines & schedules | Yes | Yes (assigned/workshop) | Yes |
| Record / update servicing | Yes | Yes | No |
| Report breakdowns | Yes | Yes | No |
| Update breakdown resolution | Yes | Yes | No |
| View reports & analytics | Yes | No | No |

---

## 4. Database Schema (Supabase PostgreSQL)

1. **`workshops`**: `id (uuid PK)`, `name`, `address`, `phone`, `email`, `created_at`, `updated_at`
2. **`profiles`**: `id (uuid PK -> auth.users)`, `workshop_id (uuid FK)`, `full_name`, `email`, `phone`, `role ('admin' | 'technician' | 'staff')`, `is_active`, `created_at`, `updated_at`
3. **`machines`**: `id (uuid PK)`, `workshop_id (uuid FK)`, `name`, `code`, `category`, `manufacturer`, `model`, `serial_number`, `location`, `status ('active' | 'maintenance' | 'breakdown' | 'inactive')`, `service_interval_days`, `last_service_date`, `next_service_date`, `assigned_technician_id (uuid FK -> profiles)`, `notes`, `created_at`, `updated_at`
4. **`service_records`**: `id (uuid PK)`, `workshop_id (uuid FK)`, `machine_id (uuid FK)`, `technician_id (uuid FK -> profiles)`, `service_date`, `next_service_date`, `description`, `parts_replaced`, `cost (numeric(12,2))`, `status ('completed' | 'scheduled')`, `created_at`, `updated_at`
5. **`breakdowns`**: `id (uuid PK)`, `workshop_id (uuid FK)`, `machine_id (uuid FK)`, `reported_by (uuid FK -> profiles)`, `assigned_technician_id (uuid FK -> profiles)`, `title`, `description`, `priority ('low' | 'medium' | 'high' | 'critical')`, `status ('open' | 'in_progress' | 'resolved')`, `reported_at`, `resolved_at`, `resolution_notes`, `repair_cost (numeric(12,2))`, `created_at`, `updated_at`
6. **`notifications`**: `id (uuid PK)`, `workshop_id (uuid FK)`, `user_id (uuid FK -> profiles)`, `machine_id (uuid FK)`, `type ('upcoming_service' | 'due_today' | 'overdue' | 'breakdown_alert')`, `title`, `message`, `due_date`, `is_read`, `created_at`

All tables enforce **Supabase Row Level Security (RLS)** scoped by `workshop_id` from the authenticated user's `profiles` row.

---

## 5. FastAPI REST API Design

- `GET /health` — Service health & version check
- `GET /api/v1/auth/me` — Current user profile + workshop
- `PUT /api/v1/workshops/current` — Update workshop (Admin)
- `GET /api/v1/workshops/technicians` — List workshop members (Admin/Tech)
- `PATCH /api/v1/workshops/users/{user_id}/role` — Update user role/status (Admin)
- `GET /api/v1/dashboard/summary` — Counts, upcoming, overdue, breakdowns, recent activities
- `GET/POST/PUT/DELETE /api/v1/machines` — Machine CRUD + search/filter + deactivation
- `GET/POST/PUT /api/v1/services` — Service records + machine/date/tech filters
- `GET/POST/PUT /api/v1/breakdowns` — Breakdown reports + assignment + resolution
- `GET/PATCH /api/v1/notifications` — Service reminders & read status
- `GET /api/v1/reports/analytics` — Expenses, availability, service stats, breakdown analytics
- `POST /api/v1/sync/batch` — Offline SQLite batch sync endpoint with last-write-wins / timestamp conflict check

---

## 6. Offline-First & Sync Strategy

- **Local SQLite (`expo-sqlite`)** mirrors `machines`, `service_records`, `breakdowns`, `notifications`, and a `sync_queue` table (`id`, `entity_type`, `entity_id`, `operation`, `payload_json`, `client_updated_at`, `status`, `retry_count`, `last_error`).
- **Connectivity Detection (`@react-native-community/netinfo`)** triggers automatic background sync when online.
- **Conflict Handling**: Server compares `client_updated_at` with `updated_at`; newer server records return a conflict notice while preserving data integrity.
