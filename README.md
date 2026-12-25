# Workshop Maintenance Tracker

A full-stack, offline-first mobile application for small workshops to track machine inventory, record servicing history, schedule maintenance reminders, manage breakdown reports, and analyze maintenance costs.

---

## Tech Stack

- **Mobile Frontend:** React Native, Expo (SDK 58), TypeScript, React Navigation, Expo SQLite, Expo Notifications, NetInfo
- **Backend API:** Python 3.14, FastAPI, Pydantic v2, PyJWT, Uvicorn
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS)
- **Builds & Release:** Expo EAS (`preview` APK & `production` AAB)

---

## Project Structure

```text
Common-Template/
├── Source-Code/
│   ├── mobile/        # React Native + Expo + TypeScript app
│   ├── backend/       # Python FastAPI REST API + pytest suite
│   └── supabase/      # PostgreSQL migrations (001_initial_schema.sql, 002_rls_policies.sql)
├── apk/               # Release APK / AAB artifacts
├── assets/screenshots/# Application preview screenshots
├── ARCHITECTURE.md    # System architecture & API specification
└── TESTING_REPORT.md  # Verification & test results
```

---

## Setup & Installation

### 1. Supabase Database
1. Create a Supabase project.
2. Run the SQL migrations in order in the Supabase SQL Editor:
   - `Source-Code/supabase/migrations/001_initial_schema.sql`
   - `Source-Code/supabase/migrations/002_rls_policies.sql`

### 2. FastAPI Backend
```powershell
cd Source-Code\backend
copy .env.example .env
# Fill in SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_JWT_SECRET
# (Or leave ALLOW_DEMO_MODE=true for local demo/testing without Supabase)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Run backend tests:
```powershell
cd Source-Code\backend
.\.venv\Scripts\python.exe -m pytest -v
```

### 3. React Native / Expo Mobile App
```powershell
cd Source-Code\mobile
copy .env.example .env
# Set EXPO_PUBLIC_API_URL (e.g. http://10.0.2.2:8000 for Android emulator or your LAN IP)
npm install
npx expo start
```

Type-check:
```powershell
cd Source-Code\mobile
npx tsc --noEmit
```

### 4. Android APK & AAB Builds (Expo EAS)
```powershell
cd Source-Code\mobile
npx eas login
npx eas build -p android --profile preview     # Builds Android APK
npx eas build -p android --profile production  # Builds Android AAB
```

---

## Demo Accounts (Local Demo Mode)
- **Admin:** `admin@workshop.local` / `admin123`
- **Technician:** `tech@workshop.local` / `tech123`
- **Staff:** `staff@workshop.local` / `staff123`
