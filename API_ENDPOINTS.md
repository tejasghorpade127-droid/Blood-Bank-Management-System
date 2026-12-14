# Complete Django REST Framework API Endpoint Inventory

**Base URL:** `/api/v1/`  
**Conventions:** Django REST Framework (DRF) ViewSets/APIViews, trailing slashes, standard JSON responses, `PageNumberPagination` (`?page=1&page_size=10`), `SearchFilter` (`?search=`), `OrderingFilter` (`?ordering=`), and `DjangoFilterBackend`.

---

## Module 1: Authentication & Session Management

> **Note:** The provided MySQL schema (`Blood_Bank_Management_System`) does not include an authentication table. These endpoints map to Django's built-in `User` model (`auth_user`) or a custom `User` model.

### 1.1 `POST /api/v1/auth/register/`
- **Purpose:** Submit a staff access request (creates an inactive/pending user account awaiting admin approval).
- **Related DB Tables:** `auth_user` (Django)
- **Required Request Fields:** `full_name` (or `fullName`), `username` (3–32 chars, `[A-Za-z0-9_-]`), `password` (min 8 chars)
- **Optional Request Fields:** `email`
- **Query Parameters:** None
- **Expected JSON Response (`201 Created`):**
  ```json
  { "message": "Your staff access request is waiting for administrator approval." }
  ```
- **Expected Status Codes:** `201 Created`, `400 Bad Request`, `409 Conflict`, `429 Too Many Requests`
- **Authentication & Permissions:** `AllowAny` (Public)

### 1.2 `POST /api/v1/auth/login/`
- **Purpose:** Authenticate user and establish session cookie or issue JWT pair.
- **Related DB Tables:** `auth_user` (Django)
- **Required Request Fields:** `username`, `password`
- **Optional Request Fields:** None
- **Query Parameters:** None
- **Expected JSON Response (`200 OK`):**
  ```json
  {
    "user": { "id": 1, "fullName": "LifeLine Administrator", "username": "TT1", "role": "admin" }
  }
  ```
- **Expected Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden` (pending/rejected account), `429 Too Many Requests`
- **Authentication & Permissions:** `AllowAny` (Public)

### 1.3 `GET /api/v1/auth/me/`
- **Purpose:** Retrieve the currently authenticated user's profile and role.
- **Related DB Tables:** `auth_user` (Django)
- **Required / Optional Request Fields:** None
- **Query Parameters:** None
- **Expected JSON Response (`200 OK`):**
  ```json
  { "user": { "id": 1, "fullName": "LifeLine Administrator", "username": "TT1", "role": "admin" } }
  ```
- **Expected Status Codes:** `200 OK`, `401 Unauthorized`
- **Authentication & Permissions:** `IsAuthenticated`

### 1.4 `POST /api/v1/auth/logout/`
- **Purpose:** End the active session or blacklist the refresh token.
- **Related DB Tables:** `django_session` / JWT blacklist
- **Required Request Fields:** None (or `refresh` if using JWT)
- **Optional Request Fields:** None
- **Query Parameters:** None
- **Expected JSON Response (`200 OK`):** `{ "message": "Signed out successfully." }`
- **Expected Status Codes:** `200 OK`, `204 No Content`, `401 Unauthorized`
- **Authentication & Permissions:** `IsAuthenticated`

### 1.5 `POST /api/v1/auth/token/refresh/` *(Recommended for JWT)*
- **Purpose:** Obtain a new access token from a valid refresh token.
- **Related DB Tables:** `auth_user` / JWT blacklist
- **Required Request Fields:** `refresh`
- **Optional Request Fields:** None
- **Query Parameters:** None
- **Expected JSON Response (`200 OK`):** `{ "access": "<jwt>" }`
- **Expected Status Codes:** `200 OK`, `401 Unauthorized`
- **Authentication & Permissions:** `AllowAny` (with valid refresh token)

---

## Module 2: Dashboard, Analytics, Reports & Notifications

### 2.1 `GET /api/v1/dashboard/`
- **Purpose:** Aggregate operational KPIs, 8-blood-group inventory summary, recent donors, monthly donation trends, request status breakdown, and recent activity feed.
- **Related DB Tables:** `donor`, `blood_bank`, `blood_stock`, `blood_request`, `blood_donation`
- **Required / Optional Request Fields:** None
- **Query Parameters:** None
- **Expected JSON Response (`200 OK`):**
  ```json
  {
    "stats": {
      "donors": 10, "banks": 10, "units": 162, "requests": 10,
      "pendingRequests": 5, "completedDonations": 7, "expiringUnits": 28, "criticalGroups": 0
    },
    "stock": [
      { "group": "A+", "bloodGroup": "A+", "units": 42, "totalStored": 42, "expiringSoon": 22, "lastUpdated": "2026-11-09", "status": "Healthy" }
    ],
    "recentDonors": [],
    "analytics": {
      "monthlyDonations": [{ "month": "2026-01", "donations": 8, "volumeMl": 2050 }],
      "requestsByStatus": [{ "status": "Pending", "count": 5 }, { "status": "Done", "count": 5 }],
      "recentActivity": [{ "id": "request-1", "type": "request", "title": "Request #1 (A+)", "meta": "High · Pending", "date": "2026-02-01" }]
    }
  }
  ```
- **Expected Status Codes:** `200 OK`, `401 Unauthorized`
- **Authentication & Permissions:** `IsAuthenticated` (Staff & Admin)

### 2.2 `GET /api/v1/reports/inventory/` *(Recommended)*
- **Purpose:** Dedicated inventory & expiry report (supports JSON or CSV export).
- **Related DB Tables:** `blood_stock`, `blood_bank`
- **Query Parameters:** `bank_id`, `blood_group`, `expiring_within_days`, `format` (`json` | `csv`)
- **Expected Status Codes:** `200 OK`, `401 Unauthorized`
- **Authentication & Permissions:** `IsAuthenticated`

### 2.3 `GET /api/v1/reports/donations/` *(Recommended)*
- **Purpose:** Monthly donation counts and volume (ml) report.
- **Related DB Tables:** `blood_donation`, `blood_bank`
- **Query Parameters:** `start_date`, `end_date`, `bank_id`, `format` (`json` | `csv`)
- **Expected Status Codes:** `200 OK`, `401 Unauthorized`
- **Authentication & Permissions:** `IsAuthenticated`

### 2.4 `GET /api/v1/notifications/` *(Recommended)*
- **Purpose:** Server-computed operational threshold alerts (out-of-stock, critical `<=5` units, expiring `<=14` days, urgent pending requests) and activity log.
- **Related DB Tables:** `blood_stock`, `blood_request`, `donor`, `blood_donation`
- **Query Parameters:** `severity` (`critical` | `warning` | `info`)
- **Expected Status Codes:** `200 OK`, `401 Unauthorized`
- **Authentication & Permissions:** `IsAuthenticated`

---

## Module 3: Donor Management (`donor`)

### 3.1 `GET /api/v1/donors/` & `POST /api/v1/donors/`
- **Purpose:** List/search donors or register a new donor.
- **Related DB Tables:** `donor`
- **Required Request Fields (POST):** `donor_id` *(until `AUTO_INCREMENT` is added)*, `name`, `blood_group`
- **Optional Request Fields (POST):** `age` (`>= 18`), `phone` (unique), `city` (default `'Unknown'`), `email` (unique)
- **Query Parameters (GET):** `search`, `blood_group`, `city`, `ordering`, `page`, `page_size`
- **Expected JSON Response:** Paginated list `{ "count": 10, "next": null, "previous": null, "results": [...] }` (`200 OK`) / Created donor (`201 Created`)
- **Expected Status Codes:** `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; `POST`: `IsAdminUser`

### 3.2 `GET / PUT / PATCH / DELETE /api/v1/donors/{id}/`
- **Purpose:** Retrieve, full-update, partial-update, or delete a donor.
- **Related DB Tables:** `donor`
- **Expected Status Codes:** `200 OK`, `204 No Content` (`DELETE`), `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (FK referenced)
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; `PUT/PATCH/DELETE`: `IsAdminUser`

### 3.3 Relationship & Stored Procedure Endpoints for Donors *(Missing in current API)*
- `GET /api/v1/donors/{id}/donations/` — Maps to stored procedure `GetDonationsByDonor(id)` (`blood_donation` where `donor_id = id`).
- `GET /api/v1/donors/{id}/tests/` — Returns `blood_test` records for donor.
- `GET /api/v1/donors/{id}/appointments/` — Returns `appointment` records for donor.
- `GET /api/v1/donors/by-blood-group/?blood_group=B%2B` — Maps to intended behavior of `GetDonorsByBloodGroup`.

---

## Module 4: Hospital Management (`hospital`)

### 4.1 `GET / POST /api/v1/hospitals/` & `GET / PUT / PATCH / DELETE /api/v1/hospitals/{id}/`
- **Purpose:** Full CRUD for registered hospitals.
- **Related DB Tables:** `hospital`
- **Required Request Fields (POST):** `hospital_id` *(until `AUTO_INCREMENT` is added)*
- **Optional Request Fields (POST):** `Address`, `city`, `phone` (10 chars, unique), `register_number` (int), `contact_persson` (max 20 chars)
- **Query Parameters (GET):** `search`, `city`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

### 4.2 Relationship & Stored Procedure Endpoints for Hospitals *(Missing in current API)*
- `GET /api/v1/hospitals/{id}/recipients/` — Maps to stored procedure `GetRecipientsByHospital(id)`.
- `GET /api/v1/hospitals/{id}/doctors/` — Returns `doctor` records for hospital.
- `GET /api/v1/hospitals/{id}/blood-requests/` — Returns `blood_request` records for hospital.

---

## Module 5: Recipient Management (`recipient`)

### 5.1 `GET / POST /api/v1/recipients/` & `GET / PUT / PATCH / DELETE /api/v1/recipients/{id}/`
- **Purpose:** Full CRUD for blood recipients.
- **Related DB Tables:** `recipient`, `hospital`
- **Required Request Fields (POST):** `recipient_id` *(until `AUTO_INCREMENT` is added)*, `name`, `blood_group`, `gender`
- **Optional Request Fields (POST):** `hospital_id` (FK), `age` (`>= 0`), `phone` (unique), `city` (default `'Unknown'`)
- **Query Parameters (GET):** `search`, `blood_group`, `city`, `hospital_id`, `gender`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

---

## Module 6: Blood Bank Management (`blood_bank`)

### 6.1 `GET / POST /api/v1/blood-banks/` & `GET / PUT / PATCH / DELETE /api/v1/blood-banks/{id}/`
- **Purpose:** Full CRUD for blood bank facilities.
- **Related DB Tables:** `blood_bank`
- **Required Request Fields (POST):** `bank_name`
- **Optional Request Fields (POST):** `address`, `city`, `state`, `phone`, `email` (unique)
- **Query Parameters (GET):** `search`, `city`, `state`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

### 6.2 Relationship & Stored Procedure Endpoints for Blood Banks *(Missing in current API)*
- `GET /api/v1/blood-banks/{id}/stock/` — Maps to stored procedure `GetAvailableStockByBank(id)`.
- `GET /api/v1/blood-banks/{id}/donations/` — Returns `blood_donation` records at bank.
- `GET /api/v1/blood-banks/{id}/appointments/` — Returns `appointment` records at bank.

---

## Module 7: Blood Inventory (`blood_stock`)

### 7.1 `GET / POST /api/v1/blood-stock/` & `GET / PUT / PATCH / DELETE /api/v1/blood-stock/{id}/`
- **Purpose:** Full CRUD for blood stock batches.
- **Related DB Tables:** `blood_stock`, `blood_bank`
- **Required Request Fields (POST):** `blood_group`
- **Optional Request Fields (POST):** `bank_id` (FK), `component_type`, `units_available` (default `0`), `collection_date`, `expiry_date`
- **Query Parameters (GET):** `search`, `bank_id`, `blood_group`, `component_type`, `expiring_within_days`, `exclude_expired`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

---

## Module 8: Blood Donations (`blood_donation`)

### 8.1 `GET / POST /api/v1/blood-donations/` & `GET / PUT / PATCH / DELETE /api/v1/blood-donations/{id}/`
- **Purpose:** Full CRUD for blood donation records.
- **Related DB Tables:** `blood_donation`, `donor`, `blood_bank`
- **Required Request Fields (POST):** `donation_date`, `blood_group`, `hemoglobin_level`
- **Optional Request Fields (POST):** `donor_id` (FK), `bank_id` (FK), `quantity` (`< 350`), `donation_status` (`pending` | `done`)
- **Query Parameters (GET):** `search`, `donor_id`, `bank_id`, `blood_group`, `donation_status`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

### 8.2 Relationship Endpoint *(Missing in current API)*
- `GET /api/v1/blood-donations/{id}/tests/` — Returns `blood_test` records for a donation.

---

## Module 9: Blood Requests (`blood_request`)

### 9.1 `GET / POST /api/v1/blood-requests/` & `GET / PUT / PATCH / DELETE /api/v1/blood-requests/{id}/`
- **Purpose:** Full CRUD for hospital/recipient blood requests.
- **Related DB Tables:** `blood_request`, `recipient`, `hospital`
- **Required Request Fields (POST):** `request_date`
- **Optional Request Fields (POST):** `recipient_id` (FK), `hospital_id` (FK), `blood_group` (`A+`..`AB-`), `priority` (`High` | `Low`), `request_status` (`Pending` | `Done`)
- **Query Parameters (GET):** `search`, `recipient_id`, `hospital_id`, `blood_group`, `priority`, `request_status`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

### 9.2 `PATCH /api/v1/blood-requests/{id}/status/` *(Recommended custom action)*
- **Purpose:** Dedicated status transition endpoint for the frontend's inline Approve/Reject buttons (`ManagementPage` lines 998–1026).
- **Required Request Fields:** `request_status` (`Pending` | `Done` — note: `Rejected` requires schema update).
- **Expected Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `IsAdminUser`

---

## Module 10: Blood Transactions (`blood_transaction`)

### 10.1 `GET / POST /api/v1/blood-transactions/` & `GET / PUT / PATCH / DELETE /api/v1/blood-transactions/{id}/`
- **Purpose:** Full CRUD for blood movement/issue/return/transfer/discard transactions.
- **Related DB Tables:** `blood_transaction`, `blood_request`, `blood_stock`
- **Required Request Fields (POST):** `transaction_date`, `units_issued`
- **Optional Request Fields (POST):** `request_id` (FK), `stock_id` (FK), `transaction_type` (`Donation` | `Issue` | `Transfer` | `Return` | `Discard`), `status` (`Pending` | `Completed`)
- **Query Parameters (GET):** `search`, `request_id`, `stock_id`, `transaction_type`, `status`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

---

## Module 11: Doctors (`doctor`)

### 11.1 `GET / POST /api/v1/doctors/` & `GET / PUT / PATCH / DELETE /api/v1/doctors/{id}/`
- **Purpose:** Full CRUD for hospital doctors.
- **Related DB Tables:** `doctor`, `hospital`
- **Required Request Fields (POST):** `doctor_name`, `phone` (10 chars, unique), `email` (unique), `licence_number` (unique)
- **Optional Request Fields (POST):** `specilization` (default `'general'`), `hospital_id` (FK), `experience` (default `0`, `>= 0`)
- **Query Parameters (GET):** `search`, `hospital_id`, `specilization`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

---

## Module 12: Staff & User Access Management (`staff` + Django `auth_user`)

### 12.1 `GET / POST /api/v1/staff/` & `GET / PUT / PATCH / DELETE /api/v1/staff/{id}/`
- **Purpose:** Full CRUD for blood bank staff HR records.
- **Related DB Tables:** `staff`
- **Required Request Fields (POST):** `staff_name`, `gender` (`male` | `female` | `other`), `phone` (10 chars, unique), `email` (unique), `address`
- **Optional Request Fields (POST):** `role` (default `'helper'`), `salary` (default `15000.00`, `> 0`)
- **Query Parameters (GET):** `search`, `role`, `gender`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `IsAdminUser` (Admin Only, enforced in `ManagementPage` line 867)

### 12.2 `GET /api/v1/staff/pending/`
- **Purpose:** List pending staff access requests for `StaffApprovals` component.
- **Related DB Tables:** `auth_user` (Django)
- **Expected JSON Response (`200 OK`):** `{ "staff": [{ "id": 2, "fullName": "Jane Doe", "username": "janedoe" }] }`
- **Authentication & Permissions:** `IsAdminUser`

### 12.3 `PATCH /api/v1/staff/{id}/status/`
- **Purpose:** Approve (`active`) or reject (`rejected`) a pending staff access request.
- **Related DB Tables:** `auth_user` (Django)
- **Required Request Fields:** `status` (`"active"` | `"rejected"`)
- **Expected JSON Response (`200 OK`):** `{ "message": "Staff account approved." }`
- **Authentication & Permissions:** `IsAdminUser`

---

## Module 13: Blood Tests (`blood_test`)

### 13.1 `GET / POST /api/v1/blood-tests/` & `GET / PUT / PATCH / DELETE /api/v1/blood-tests/{id}/`
- **Purpose:** Full CRUD for infectious disease screening records.
- **Related DB Tables:** `blood_test`, `blood_donation`, `donor`
- **Required Request Fields (POST):** `blood_group`, `HIV_result`, `Hepatitis_result`, `malaria_result`, `test_date`
- **Optional Request Fields (POST):** `donation_id` (FK), `donor_id` (FK)
- **Query Parameters (GET):** `search`, `donation_id`, `donor_id`, `blood_group`, `HIV_result`, `Hepatitis_result`, `malaria_result`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

---

## Module 14: Appointments (`appointment`)

### 14.1 `GET / POST /api/v1/appointments/` & `GET / PUT / PATCH / DELETE /api/v1/appointments/{id}/`
- **Purpose:** Full CRUD for donor appointments.
- **Related DB Tables:** `appointment`, `donor`, `blood_bank`
- **Required Request Fields (POST):** `appointment_date`, `appointment_time`, `purpose`, `appointment_status`
- **Optional Request Fields (POST):** `donor_id` (FK), `bank_id` (FK), `remarks`
- **Query Parameters (GET):** `search`, `donor_id`, `bank_id`, `appointment_status`, `purpose`, `appointment_date`, `ordering`, `page`, `page_size`
- **Expected Status Codes:** `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`
- **Authentication & Permissions:** `GET`: `IsAuthenticated`; Write: `IsAdminUser`

---

## Module 15: Health Check

### 15.1 `GET /api/v1/health/`
- **Purpose:** Verify API and database availability (referenced in `src/services/api-client.test.js`).
- **Expected JSON Response (`200 OK`):** `{ "status": "ok" }`
- **Authentication & Permissions:** `AllowAny`
