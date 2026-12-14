# API Requirements Specification (Frontend → Database → DRF API)

**Project:** LifeLine Blood Bank Management System  
**Target Backend Standard:** Django REST Framework (DRF) (`/api/v1/...`)  
**Database Source of Truth:** `Blood_Bank_Management_System` (12 tables + 4 stored procedures)  
**Audit Scope:** Documentation only — no backend implementation.

---

## 1. Frontend Architecture & Existing API Configuration Summary

The existing React frontend (`src/App.jsx`, `src/config/routes.js`, `src/config/api.js`, `src/services/api-client.js`) currently targets an unversioned generic API (`/api/auth/*`, `/api/dashboard`, `/api/records/:page`, `/api/records/:page/:id`, `/api/staff/pending`, `/api/staff/:id/status`).

To align with **Django REST Framework** conventions, all required endpoints are specified under `/api/v1/` with explicit resource nouns, standard HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), DRF pagination/filtering/ordering, and explicit authentication/permission rules.

---

## 2. Page-by-Page & Component-by-Component API Requirements

### 2.1 Public & Authentication Screens

| Frontend Page / Component | User Action | Related DB Table(s) | Required DRF Endpoint | HTTP Method | Parameters | Request Body | Expected Response | Auth Required |
|---|---|---|---|---|---|---|---|---|
| `App.jsx` (Global mount) | Check active user session on app load | Django `auth_user` (or custom `User`) | `/api/v1/auth/me/` | `GET` | None | None | `200 OK`: `{ "user": { "id", "fullName", "username", "role" } }` | Yes (Session / JWT) |
| `LandingPage` (`/`) | View public landing page, click "Staff login" / "Request staff access" | None (client-side routing) | None (triggers `/api/v1/auth/me/` on mount only) | — | — | — | — | No |
| `LoginPage` (`/login`, mode=`login`) | Submit username & password to sign in | Django `auth_user` | `/api/v1/auth/login/` | `POST` | None | `{ "username": "string", "password": "string" }` | `200 OK`: `{ "user": { "id", "fullName", "username", "role" }, "access"?, "refresh"? }` | No (Public) |
| `LoginPage` (`/login`, mode=`register`) | Submit staff access request (`fullName`, `username`, `password`, `confirmPassword` validated client-side) | Django `auth_user` (inactive/pending) | `/api/v1/auth/register/` | `POST` | None | `{ "fullName": "string", "username": "string", "password": "string" }` | `201 Created`: `{ "message": "Account request submitted for admin approval." }` | No (Public) |
| `App.jsx` / `AdminSidebar` (Topbar Logout) | Click "Log out" button | Django session / JWT blacklist | `/api/v1/auth/logout/` | `POST` | None | Optional `{ "refresh": "string" }` (JWT) | `200 OK` / `204 No Content` | Yes |
| `api-client.js` (Token lifecycle, DRF recommended) | Refresh expired JWT access token | Django JWT / `auth_user` | `/api/v1/auth/token/refresh/` | `POST` | None | `{ "refresh": "string" }` | `200 OK`: `{ "access": "string" }` | No (Refresh token) |

---

### 2.2 Dashboard, Reports, Notifications & Settings

| Frontend Page / Component | User Action | Related DB Table(s) | Required DRF Endpoint | HTTP Method | Parameters | Request Body | Expected Response | Auth Required |
|---|---|---|---|---|---|---|---|---|
| `DashboardOverview` (`/dashboard`) | Load KPI cards (Total Donors, Available Units, Pending Requests, Completed Donations, Critical Groups, Expiring Soon), 8-group `BloodInventoryGrid`, `DashboardCharts`, Priority Alerts | `donor`, `blood_bank`, `blood_stock`, `blood_request`, `blood_donation` | `/api/v1/dashboard/` | `GET` | None | None | `200 OK`: `{ "stats": {...}, "stock": [...], "recentDonors": [...], "analytics": { "monthlyDonations": [...], "requestsByStatus": [...], "recentActivity": [...] } }` | Yes (Staff/Admin) |
| `DashboardOverview` (Quick Actions & Inventory Card "Manage" / "Details") | Navigate to module or inspect blood group modal | `blood_stock` | Uses `dashboard` payload; optionally `/api/v1/blood-stock/?blood_group={group}` | `GET` | `blood_group` | None | Paginated `blood_stock` list | Yes (Staff/Admin) |
| `ReportsPage` (`/manage/reports`) | View KPIs, charts, inventory summary table, export CSV | `donor`, `blood_stock`, `blood_request`, `blood_donation` | `/api/v1/dashboard/` (current) + recommended `/api/v1/reports/inventory/` & `/api/v1/reports/donations/` | `GET` | Optional `start_date`, `end_date`, `format=csv` | None | JSON summary or CSV file download | Yes (Staff/Admin) |
| `NotificationsPage` (`/manage/notifications`) | View active threshold alerts & recent activity timeline | `blood_stock`, `blood_request`, `donor`, `blood_donation` | `/api/v1/dashboard/` (current) + recommended `/api/v1/notifications/` | `GET` | Optional `severity` | None | `{ "alerts": [...], "recentActivity": [...] }` | Yes (Staff/Admin) |
| `SettingsPage` (`/manage/settings`) | Toggle theme, toggle sidebar, view signed-in user info | None (`localStorage` + `auth/me`) | `/api/v1/auth/me/` (read) | `GET` | None | None | `{ "user": {...} }` | Yes |

---

### 2.3 Management CRUD Modules (`ManagementPage` + `DataTableShell` + `RecordDetailDrawer`)

All 12 management pages share the same UI pattern:
- **List + Search + Filter + Sort + Paginate + Export CSV:** `DataTableShell`
- **Inspect Row:** `RecordDetailDrawer` (click row)
- **Create Record (Admin only):** `+ Add record` form
- **Edit Record (Admin only):** `Edit` row button / drawer button
- **Delete Record (Admin only):** `Delete` row button with confirmation

| Frontend Route (`page`) | User Actions | DB Table | Required DRF Endpoints | Methods | Query Params | Request Body (Create/Update) | Expected Response | Auth & Permissions |
|---|---|---|---|---|---|---|---|---|
| `/manage/donors` | List, search, filter (`bloodGroup`, `city`), view detail, create, edit, delete | `donor` | `/api/v1/donors/`<br>`/api/v1/donors/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `blood_group`, `city`, `ordering`, `page`, `page_size` | `donor_id` (if not auto_increment), `name`, `age` (>=18), `blood_group`, `phone`, `city`, `email` | List: paginated `{ count, next, previous, results }` (or `{ columns, fields, rows }`); Item: donor object | Read: Staff/Admin<br>Write: Admin |
| `/manage/hospitals` | List, search, filter (`city`), view detail, create, edit, delete | `hospital` | `/api/v1/hospitals/`<br>`/api/v1/hospitals/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `city`, `ordering`, `page`, `page_size` | `hospital_id` (if not auto_increment), `Address`, `city`, `phone` (10 chars), `register_number`, `contact_persson` | Paginated hospital list / hospital object | Read: Staff/Admin<br>Write: Admin |
| `/manage/recipients` | List, search, filter (`bloodGroup`, `city`), view detail, create, edit, delete | `recipient` | `/api/v1/recipients/`<br>`/api/v1/recipients/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `blood_group`, `city`, `hospital_id`, `ordering`, `page`, `page_size` | `recipient_id` (if not auto_increment), `hospital_id`, `name`, `age` (>=0), `blood_group`, `phone`, `city`, `gender` | Paginated recipient list / recipient object | Read: Staff/Admin<br>Write: Admin |
| `/manage/blood_banks` | List, search, filter (`city`), view detail, create, edit, delete | `blood_bank` | `/api/v1/blood-banks/`<br>`/api/v1/blood-banks/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `city`, `state`, `ordering`, `page`, `page_size` | `bank_name`, `address`, `city`, `state`, `phone`, `email` | Paginated blood bank list / blood bank object | Read: Staff/Admin<br>Write: Admin |
| `/manage/blood_stock` | List, search, filter (`bloodGroup`, `componentType`), view detail, create, edit, delete | `blood_stock` | `/api/v1/blood-stock/`<br>`/api/v1/blood-stock/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `bank_id`, `blood_group`, `component_type`, `expiring_within_days`, `ordering`, `page`, `page_size` | `bank_id`, `blood_group`, `component_type`, `units_available`, `collection_date`, `expiry_date` | Paginated stock list / stock object | Read: Staff/Admin<br>Write: Admin |
| `/manage/blood_donation` | List, search, filter (`bloodGroup`, `status`), view detail, create, edit, delete | `blood_donation` | `/api/v1/blood-donations/`<br>`/api/v1/blood-donations/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `donor_id`, `bank_id`, `blood_group`, `donation_status`, `ordering`, `page`, `page_size` | `donor_id`, `bank_id`, `donation_date`, `blood_group`, `quantity` (<350), `hemoglobin_level`, `donation_status` (`pending`/`done`) | Paginated donation list / donation object | Read: Staff/Admin<br>Write: Admin |
| `/manage/blood_request` | List, search, filter (`bloodGroup`, `priority`, `status`), view detail, create, edit, delete, **inline Approve/Reject** | `blood_request` | `/api/v1/blood-requests/`<br>`/api/v1/blood-requests/{id}/`<br>`/api/v1/blood-requests/{id}/status/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE`<br>`PATCH` | `search`, `recipient_id`, `hospital_id`, `blood_group`, `priority`, `request_status`, `ordering`, `page`, `page_size` | `recipient_id`, `hospital_id`, `blood_group`, `request_date`, `priority` (`High`/`Low`), `request_status` (`Pending`/`Done`) | Paginated request list / request object | Read: Staff/Admin<br>Write/Approve: Admin |
| `/manage/blood_transaction` | List, search, filter (`status`), view detail, create, edit, delete | `blood_transaction` | `/api/v1/blood-transactions/`<br>`/api/v1/blood-transactions/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `request_id`, `stock_id`, `transaction_type`, `status`, `ordering`, `page`, `page_size` | `request_id`, `stock_id`, `transaction_date`, `units_issued`, `transaction_type`, `status` | Paginated transaction list / transaction object | Read: Staff/Admin<br>Write: Admin |
| `/manage/doctors` | List, search, view detail, create, edit, delete | `doctor` | `/api/v1/doctors/`<br>`/api/v1/doctors/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `hospital_id`, `specilization`, `ordering`, `page`, `page_size` | `doctor_name`, `specilization`, `hospital_id`, `phone` (10 chars), `email`, `experience` (>=0), `licence_number` | Paginated doctor list / doctor object | Read: Staff/Admin<br>Write: Admin |
| `/manage/blood_test` | List, search, view detail, create, edit, delete | `blood_test` | `/api/v1/blood-tests/`<br>`/api/v1/blood-tests/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `donation_id`, `donor_id`, `blood_group`, `HIV_result`, `Hepatitis_result`, `malaria_result`, `ordering`, `page`, `page_size` | `donation_id`, `donor_id`, `blood_group`, `HIV_result`, `Hepatitis_result`, `malaria_result`, `test_date` | Paginated test list / test object | Read: Staff/Admin<br>Write: Admin |
| `/manage/appointment` | List, search, filter (`status`, `purpose`), view detail, create, edit, delete | `appointment` | `/api/v1/appointments/`<br>`/api/v1/appointments/{id}/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE` | `search`, `donor_id`, `bank_id`, `appointment_status`, `purpose`, `appointment_date`, `ordering`, `page`, `page_size` | `donor_id`, `bank_id`, `appointment_date`, `appointment_time`, `purpose`, `appointment_status`, `remarks` | Paginated appointment list / appointment object | Read: Staff/Admin<br>Write: Admin |
| `/manage/staff` (`StaffApprovals` + `ManagementPage`) | List pending staff access requests; Approve/Reject; CRUD staff HR records | `staff` + Django `auth_user` | `/api/v1/staff/`<br>`/api/v1/staff/{id}/`<br>`/api/v1/staff/pending/`<br>`/api/v1/staff/{id}/status/` | `GET`, `POST`<br>`GET`, `PUT`, `PATCH`, `DELETE`<br>`GET`<br>`PATCH` | `search`, `role`, `gender`, `ordering`, `page`, `page_size` | Staff: `staff_name`, `gender`, `phone`, `email`, `address`, `role`, `salary`<br>Status: `{ "status": "active" \| "rejected" }` | Paginated staff list / pending list / status message | **Admin Only** |
