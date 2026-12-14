# API Gap & Schema Compatibility Report

This report compares the **existing frontend** (`src/`), **existing API configuration** (`src/config/api.js`, `server/index.js`), and the **provided MySQL schema** (`Blood_Bank_Management_System`) against **Django REST Framework (DRF)** standards.

---

## 1. Existing Endpoints vs. DRF Target Endpoints

| Existing Endpoint (`src/config/api.js` / `server/index.js`) | Status | DRF Target Endpoint | Gap / Issue |
|---|---|---|---|
| `GET /api/health` | Exists in Express, unused in `api.js` | `GET /api/v1/health/` | Missing `/v1/` versioning and trailing slash. |
| `POST /api/auth/register` | Exists | `POST /api/v1/auth/register/` | Missing `/v1/` & trailing slash; no user auth table in provided SQL schema. |
| `POST /api/auth/login` | Exists | `POST /api/v1/auth/login/` | Missing `/v1/` & trailing slash; no JWT refresh endpoint if JWT is chosen. |
| `GET /api/auth/me` | Exists | `GET /api/v1/auth/me/` | Missing `/v1/` & trailing slash. |
| `POST /api/auth/logout` | Exists | `POST /api/v1/auth/logout/` | Missing `/v1/` & trailing slash. |
| `GET /api/dashboard` | Exists | `GET /api/v1/dashboard/` | Missing `/v1/` & trailing slash. |
| `GET /api/records/:page` | Exists (polymorphic) | `GET /api/v1/{resource}/` (12 separate endpoints) | Generic `:page` endpoint does not follow DRF resource-per-ViewSet convention; lacks server-side pagination & `DjangoFilterBackend`. |
| `POST /api/records/:page` | Exists (polymorphic) | `POST /api/v1/{resource}/` | Same polymorphic URL issue. |
| *(None)* | **Missing** | `GET /api/v1/{resource}/{id}/` | No single-record `GET` endpoint exists; `RecordDetailDrawer` relies on list payload. |
| *(None)* | **Missing** | `PUT /api/v1/{resource}/{id}/` | Only `PATCH` exists; `PUT` (full replacement) is not implemented. |
| `PATCH /api/records/:page/:id` | Exists (polymorphic) | `PATCH /api/v1/{resource}/{id}/` | Same polymorphic URL issue. |
| `DELETE /api/records/:page/:id` | Exists (polymorphic) | `DELETE /api/v1/{resource}/{id}/` | Same polymorphic URL issue. |
| `GET /api/staff/pending` | Exists | `GET /api/v1/staff/pending/` | Missing `/v1/` & trailing slash; operates on user accounts, not `staff` table. |
| `PATCH /api/staff/:id/status` | Exists | `PATCH /api/v1/staff/{id}/status/` | Missing `/v1/` & trailing slash. |

---

## 2. Incomplete CRUD Operations

- **Missing `GET /{id}/` (Retrieve):** All 12 management resources lack a dedicated single-record retrieval endpoint (`0%` coverage for `GET by ID` in existing API).
- **Missing `PUT /{id}/` (Full Update):** All 12 management resources lack `PUT` (`0%` coverage in existing API; only `PATCH` is wired).
- **Overall Existing CRUD Coverage (per 6 standard operations `LIST`, `RETRIEVE`, `CREATE`, `PUT`, `PATCH`, `DELETE` across 12 entities = 72 operations):**
  - Existing: 4 of 6 operations (`LIST`, `CREATE`, `PATCH`, `DELETE`) × 12 = **48 / 72 (66.7%)**
  - Missing: 2 of 6 operations (`RETRIEVE`, `PUT`) × 12 = **24 / 72 (33.3%)**

---

## 3. Missing Relationship, Stored-Procedure & Business Endpoints

1. **Relationship Endpoints (0% implemented):**
   - `GET /api/v1/donors/{id}/donations/` *(Stored Proc: `GetDonationsByDonor`)*
   - `GET /api/v1/donors/{id}/tests/`
   - `GET /api/v1/donors/{id}/appointments/`
   - `GET /api/v1/donors/by-blood-group/` *(Stored Proc: `GetDonorsByBloodGroup`)*
   - `GET /api/v1/hospitals/{id}/recipients/` *(Stored Proc: `GetRecipientsByHospital`)*
   - `GET /api/v1/hospitals/{id}/doctors/`
   - `GET /api/v1/hospitals/{id}/blood-requests/`
   - `GET /api/v1/blood-banks/{id}/stock/` *(Stored Proc: `GetAvailableStockByBank`)*
   - `GET /api/v1/blood-banks/{id}/donations/`
   - `GET /api/v1/blood-banks/{id}/appointments/`
   - `GET /api/v1/blood-donations/{id}/tests/`
2. **Custom Business / Reporting / Auth Endpoints:**
   - `POST /api/v1/auth/token/refresh/` (if DRF SimpleJWT is used)
   - `PATCH /api/v1/blood-requests/{id}/status/` (dedicated status workflow for inline Approve/Reject)
   - `GET /api/v1/reports/inventory/` & `GET /api/v1/reports/donations/` (currently piggybacks on `/api/dashboard` + client CSV)
   - `GET /api/v1/notifications/` (currently derived client-side in `deriveOperationalAlerts`)
   - Lightweight foreign-key lookup/options endpoints (e.g. `?fields=id,label` or `/options/`) so forms don't require typing raw integer IDs.

---

## 4. Schema & Frontend Mismatches (Critical Findings)

1. **Missing Authentication Table in SQL Schema:**
   - `LoginPage` and `StaffApprovals` require `username`, `password_hash`, `full_name`, `role` (`admin`/`staff`), and `status` (`pending`/`active`/`rejected`).
   - The `staff` table in the provided SQL is an HR table (`staff_id`, `staff_name`, `gender`, `phone`, `email`, `address`, `role`, `salary`) with **no** auth fields.
   - **Suggested Correction:** Use Django's built-in `auth_user` (or custom `User` model) for authentication/approval, keeping the 12 domain tables intact.

2. **`blood_request` Reject Action Mismatch (`src/App.jsx` lines 998–1026, 1143):**
   - Frontend `ManagementPage` has a **Reject** button sending `status: "Rejected"`, and sends camelCase keys (`recipientId`, `hospitalId`, `bloodGroup`, `requestDate`, `priority`, `status`).
   - SQL `blood_request.request_status` is `ENUM('Pending','Done')` — `'Rejected'` is **not** a valid value and will fail DB validation.
   - **Suggested Correction:** Either extend `request_status` enum to `ENUM('Pending','Done','Rejected')` in the DB, or restrict the UI action to valid states; standardize payload field names between DRF serializers and frontend `fields`.

3. **Missing `AUTO_INCREMENT` on 3 Primary Keys:**
   - `donor.donor_id`, `hospital.hospital_id`, and `recipient.recipient_id` do **not** have `AUTO_INCREMENT` in the provided SQL DDL (unlike the other 9 tables).
   - **Suggested Correction:** Add `AUTO_INCREMENT` to those 3 PKs before running Django migrations/serializers, or require `id` on `POST`.

4. **SQL Column Typos & Case Sensitivity:**
   - `hospital.Address` (capital `A`), `hospital.contact_persson` (double `s`), `doctor.specilization` (missing `a`).
   - **Suggested Correction:** Map clean DRF serializer field names (e.g. `address`, `contact_person`, `specialization`) via `source=` in Django models/serializers, or rename columns in SQL.

5. **Check Constraint vs. Data Mismatches:**
   - `blood_donation.quantity` has `CHECK (quantity < 350)` while `appointment` sample remarks state `"Donated 350 ml"`.
   - `staff.gender` has `CHECK (gender IN ('male','female','other'))` while `INSERT` uses `'Male'`/`'Female'` (fails under case-sensitive collations).
   - `GetDonorsByBloodGroup` stored procedure queries `blood_request` instead of `donor`.
   - **Suggested Correction:** Document and validate these in DRF serializers (and fix the stored procedure if used).

6. **Server-Side Pagination, Filtering & Sorting:**
   - `DataTableShell.jsx` currently paginates, filters, and sorts **client-side** on all rows returned at once.
   - **Suggested Correction:** Configure DRF `PageNumberPagination`, `DjangoFilterBackend`, `SearchFilter`, and `OrderingFilter` on all 12 list endpoints.
