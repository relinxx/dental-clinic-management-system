# BrightSmile — Dental Clinic Management System

Full-stack Dental Clinic Management System built with **React + Vite**, **React Router**, **Node.js + Express**, and **PostgreSQL**, packaged for one-click deployment on **Render** from the `develop` branch.

## Features
- **Dashboard (`/dashboard`):** Real-time summary cards (Total Doctors, Upcoming Appointments, Today's Appointments, Pending Confirmation) plus a chronological Recent & Upcoming Appointments table.
- **Doctors CRUD (`/doctors`):** Searchable/filterable roster, Add/Edit modal with client + server validation, Doctor Detail modal with linked appointments, and confirmation dialog before delete (with foreign-key protection if linked appointments exist).
- **Appointments CRUD (`/appointments`):** Filterable by patient/doctor/status/date, Book/Edit modal, inline quick status updates, doctor existence + active checks, and **30-minute overlapping slot conflict prevention (`409 Conflict`)**.
- **Resilient UI States:** Explicit loading spinners, empty states, error banners with retry, and toast notifications on every page.
- **Automatic Idempotent Seed:** On initial server boot against an empty PostgreSQL database, `seedIfEmpty()` creates the schema and seeds 5 realistic dental specialists and 8 appointments automatically.

## Architecture
```text
fullstack_dental_clinic/
├── client/                 # React 18 + Vite + react-router-dom v6 SPA
│   ├── src/components/     # Reusable Layout, Button, Badge, StatCard, Modal, ConfirmDialog, Forms
│   ├── src/pages/          # DashboardPage, DoctorsPage, AppointmentsPage
│   ├── src/services/api.js # Centralized REST service layer
│   └── src/styles/index.css
├── server/                 # Node.js + Express + PostgreSQL REST API
│   ├── src/db/             # pool.js, schema.sql, seed.js
│   ├── src/middleware/     # validate.js, errorHandler.js
│   └── src/routes/         # health.js, doctors.js, appointments.js
├── render.yaml             # Render Blueprint (PostgreSQL + Web Service on `develop` branch)
├── .env.example
└── package.json
```

## Local Setup & Commands
### Prerequisites
- Node.js 18+ (`npm`)
- PostgreSQL 14+ (local instance or Render PostgreSQL)

### 1. Environment Variables
```bash
cp .env.example .env
# Edit .env with your local DATABASE_URL (e.g. postgresql://postgres:postgres@localhost:5432/dental_clinic)
```

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Seed Database (Optional — also auto-runs on first server boot if empty)
```bash
npm run seed
```

### 4. Run Locally (Two Terminals)
```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:server

# Terminal 2 — React Vite Dev Server (http://localhost:5173)
npm run dev:client
```

## REST API Reference
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service + PostgreSQL connectivity health check |
| `GET` | `/api/doctors?search=&status=` | List doctors with active visit counts |
| `GET` | `/api/doctors/:id` | Doctor profile + assigned appointments |
| `POST` | `/api/doctors` | Create a new doctor |
| `PUT` | `/api/doctors/:id` | Update doctor details / active status |
| `DELETE` | `/api/doctors/:id` | Delete doctor (returns `409` if appointments exist) |
| `GET` | `/api/appointments?search=&status=&doctor_id=&date=` | List appointments joined with doctor info |
| `POST` | `/api/appointments` | Create appointment (`409` on 30-min overlap conflict) |
| `PUT` | `/api/appointments/:id` | Update appointment or status (`409` on overlap) |
| `DELETE` | `/api/appointments/:id` | Delete appointment |

### Example `curl` Requests
```bash
# Health check
curl http://localhost:5000/api/health

# Create a doctor
curl -X POST http://localhost:5000/api/doctors \
  -H "Content-Type: application/json" \
  -d '{"name":"Dr. Tariq Aziz","specialization":"Implantology","phone":"+92 300 1122334","email":"tariq@brightsmile.clinic","availability":"Mon-Fri, 10:00-18:00","is_active":true}'

# Book an appointment
curl -X POST http://localhost:5000/api/appointments \
  -H "Content-Type: application/json" \
  -d '{"patient_name":"Sara Khan","patient_contact":"+92 333 5566778","doctor_id":1,"appointment_date":"2026-12-10","appointment_time":"11:00","reason":"Annual dental cleaning","status":"Pending"}'
```

## Deploying to Render (1-Click Blueprint)
1. Push this repository (with the `develop` branch) to a public GitHub repo.
2. In **Render Dashboard**, click **New → Blueprint** and connect your GitHub repository (Render reads `render.yaml`, provisions the free PostgreSQL database `dental-clinic-db`, builds `client/dist`, starts `server/src/index.js`, auto-seeds mock data, and checks `/api/health`).
3. Your live public URL will serve both the React UI (`/dashboard`, `/doctors`, `/appointments`) and the Express API (`/api/*`).
