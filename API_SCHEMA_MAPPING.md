# Database Schema to DRF API Mapping

**Database:** `Blood_Bank_Management_System` (MySQL)  
**Total Domain Tables:** 12  
**Total Stored Procedures:** 4

---

## 1. Entity Relationship Overview

| Relationship | Type | Parent Table | Child Table | Foreign Key |
|---|---|---|---|---|
| Hospital → Recipients | One-to-Many (`1:N`) | `hospital(hospital_id)` | `recipient(hospital_id)` | `recipient.hospital_id` |
| Hospital → Blood Requests | One-to-Many (`1:N`) | `hospital(hospital_id)` | `blood_request(hospital_id)` | `blood_request.hospital_id` |
| Hospital → Doctors | One-to-Many (`1:N`) | `hospital(hospital_id)` | `doctor(hospital_id)` | `doctor.hospital_id` (`fk_doctor_hospital`) |
| Recipient → Blood Requests | One-to-Many (`1:N`) | `recipient(recipient_id)` | `blood_request(recipient_id)` | `blood_request.recipient_id` |
| Blood Bank → Blood Stock | One-to-Many (`1:N`) | `blood_bank(bank_id)` | `blood_stock(bank_id)` | `blood_stock.bank_id` |
| Blood Bank → Donations | One-to-Many (`1:N`) | `blood_bank(bank_id)` | `blood_donation(bank_id)` | `blood_donation.bank_id` |
| Blood Bank → Appointments | One-to-Many (`1:N`) | `blood_bank(bank_id)` | `appointment(bank_id)` | `appointment.bank_id` |
| Donor → Donations | One-to-Many (`1:N`) | `donor(donor_id)` | `blood_donation(donor_id)` | `blood_donation.donor_id` |
| Donor → Blood Tests | One-to-Many (`1:N`) | `donor(donor_id)` | `blood_test(donor_id)` | `blood_test.donor_id` |
| Donor → Appointments | One-to-Many (`1:N`) | `donor(donor_id)` | `appointment(donor_id)` | `appointment.donor_id` |
| Donation → Blood Tests | One-to-Many (`1:N`) | `blood_donation(donation_id)` | `blood_test(donation_id)` | `blood_test.donation_id` |
| Blood Request → Transactions | One-to-Many (`1:N`) | `blood_request(request_id)` | `blood_transaction(request_id)` | `blood_transaction.request_id` |
| Blood Stock → Transactions | One-to-Many (`1:N`) | `blood_stock(stock_id)` | `blood_transaction(stock_id)` | `blood_transaction.stock_id` |

*(No pure `1:1` or `M:N` join tables exist in the supplied schema; `blood_transaction` acts as an associative event table linking `blood_request` and `blood_stock`.)*

---

## 2. Table-by-Table Schema & Endpoint Mapping

### 2.1 `donor`
- **Primary Key:** `donor_id` (`INT`, **not** `AUTO_INCREMENT` in DDL)
- **Columns:**
  - `name` (`VARCHAR(100)`, `NOT NULL`)
  - `age` (`INT`, `CHECK (age >= 18)`)
  - `blood_group` (`VARCHAR(10)`, `NOT NULL`)
  - `phone` (`VARCHAR(15)`, `UNIQUE`)
  - `city` (`VARCHAR(50)`, `DEFAULT 'Unknown'`)
  - `email` (`VARCHAR(100)`, `UNIQUE`)
- **Frontend Route:** `/manage/donors`
- **DRF Endpoints:**
  - `GET / POST /api/v1/donors/`
  - `GET / PUT / PATCH / DELETE /api/v1/donors/{id}/`
  - `GET /api/v1/donors/{id}/donations/`
  - `GET /api/v1/donors/{id}/tests/`
  - `GET /api/v1/donors/{id}/appointments/`
  - `GET /api/v1/donors/by-blood-group/?blood_group=...`

### 2.2 `hospital`
- **Primary Key:** `hospital_id` (`INT`, **not** `AUTO_INCREMENT` in DDL)
- **Columns:**
  - `Address` (`TEXT`, nullable) *(note capitalized column name)*
  - `city` (`VARCHAR(30)`, nullable)
  - `phone` (`CHAR(10)`, `UNIQUE`)
  - `register_number` (`INT`, nullable)
  - `contact_persson` (`VARCHAR(20)`, nullable) *(note SQL spelling `contact_persson`)*
- **Frontend Route:** `/manage/hospitals`
- **DRF Endpoints:**
  - `GET / POST /api/v1/hospitals/`
  - `GET / PUT / PATCH / DELETE /api/v1/hospitals/{id}/`
  - `GET /api/v1/hospitals/{id}/recipients/`
  - `GET /api/v1/hospitals/{id}/doctors/`
  - `GET /api/v1/hospitals/{id}/blood-requests/`

### 2.3 `recipient`
- **Primary Key:** `recipient_id` (`INT`, **not** `AUTO_INCREMENT` in DDL)
- **Foreign Keys:** `hospital_id` → `hospital(hospital_id)`
- **Columns:**
  - `name` (`VARCHAR(100)`, `NOT NULL`)
  - `age` (`INT`, `CHECK (age >= 0)`)
  - `blood_group` (`VARCHAR(10)`, `NOT NULL`)
  - `phone` (`VARCHAR(15)`, `UNIQUE`)
  - `city` (`VARCHAR(50)`, `DEFAULT 'Unknown'`)
  - `gender` (`VARCHAR(20)`, `NOT NULL`)
- **Frontend Route:** `/manage/recipients`
- **DRF Endpoints:**
  - `GET / POST /api/v1/recipients/`
  - `GET / PUT / PATCH / DELETE /api/v1/recipients/{id}/`

### 2.4 `blood_bank`
- **Primary Key:** `bank_id` (`INT`, `AUTO_INCREMENT`)
- **Columns:**
  - `bank_name` (`VARCHAR(100)`, `NOT NULL`)
  - `address` (`VARCHAR(200)`, nullable)
  - `city` (`VARCHAR(50)`, nullable)
  - `state` (`VARCHAR(50)`, nullable)
  - `phone` (`VARCHAR(15)`, nullable)
  - `email` (`VARCHAR(100)`, `UNIQUE`)
- **Frontend Route:** `/manage/blood_banks`
- **DRF Endpoints:**
  - `GET / POST /api/v1/blood-banks/`
  - `GET / PUT / PATCH / DELETE /api/v1/blood-banks/{id}/`
  - `GET /api/v1/blood-banks/{id}/stock/`
  - `GET /api/v1/blood-banks/{id}/donations/`
  - `GET /api/v1/blood-banks/{id}/appointments/`

### 2.5 `blood_stock`
- **Primary Key:** `stock_id` (`INT`, `AUTO_INCREMENT`)
- **Foreign Keys:** `bank_id` → `blood_bank(bank_id)`
- **Columns:**
  - `blood_group` (`VARCHAR(5)`, `NOT NULL`)
  - `component_type` (`VARCHAR(50)`, nullable)
  - `units_available` (`INT`, `DEFAULT 0`)
  - `collection_date` (`DATE`, nullable)
  - `expiry_date` (`DATE`, nullable)
- **Frontend Route:** `/manage/blood_stock` (also feeds `/dashboard` & `/manage/reports`)
- **DRF Endpoints:**
  - `GET / POST /api/v1/blood-stock/`
  - `GET / PUT / PATCH / DELETE /api/v1/blood-stock/{id}/`

### 2.6 `blood_donation`
- **Primary Key:** `donation_id` (`INT`, `AUTO_INCREMENT`)
- **Foreign Keys:** `donor_id` → `donor(donor_id)`, `bank_id` → `blood_bank(bank_id)`
- **Columns:**
  - `donation_date` (`DATE`, `NOT NULL`)
  - `blood_group` (`VARCHAR(3)`, `NOT NULL`)
  - `quantity` (`INT`, `CHECK (quantity < 350)`)
  - `hemoglobin_level` (`INT`, `NOT NULL`)
  - `donation_status` (`SET('pending','done')`, nullable)
- **Frontend Route:** `/manage/blood_donation` (also feeds `/dashboard` & `/manage/reports`)
- **DRF Endpoints:**
  - `GET / POST /api/v1/blood-donations/`
  - `GET / PUT / PATCH / DELETE /api/v1/blood-donations/{id}/`
  - `GET /api/v1/blood-donations/{id}/tests/`

### 2.7 `blood_request`
- **Primary Key:** `request_id` (`INT`, `AUTO_INCREMENT`)
- **Foreign Keys:** `recipient_id` → `recipient(recipient_id)`, `hospital_id` → `hospital(hospital_id)`
- **Columns:**
  - `blood_group` (`ENUM('A+','A-','B+','B-','O+','O-','AB+','AB-')`, nullable)
  - `request_date` (`DATE`, `NOT NULL`)
  - `priority` (`ENUM('High','Low')`, nullable)
  - `request_status` (`ENUM('Pending','Done')`, nullable)
- **Frontend Route:** `/manage/blood_request` (also feeds `/dashboard` & `/manage/notifications`)
- **DRF Endpoints:**
  - `GET / POST /api/v1/blood-requests/`
  - `GET / PUT / PATCH / DELETE /api/v1/blood-requests/{id}/`
  - `PATCH /api/v1/blood-requests/{id}/status/`

### 2.8 `blood_transaction`
- **Primary Key:** `transaction_id` (`INT`, `AUTO_INCREMENT`)
- **Foreign Keys:** `request_id` → `blood_request(request_id)`, `stock_id` → `blood_stock(stock_id)`
- **Columns:**
  - `transaction_date` (`DATE`, `NOT NULL`)
  - `units_issued` (`INT`, `NOT NULL`)
  - `transaction_type` (`ENUM('Donation','Issue','Transfer','Return','Discard')`, nullable)
  - `status` (`ENUM('Pending','Completed')`, nullable)
- **Frontend Route:** `/manage/blood_transaction`
- **DRF Endpoints:**
  - `GET / POST /api/v1/blood-transactions/`
  - `GET / PUT / PATCH / DELETE /api/v1/blood-transactions/{id}/`

### 2.9 `doctor`
- **Primary Key:** `doctor_id` (`INT`, `AUTO_INCREMENT`)
- **Foreign Keys:** `hospital_id` → `hospital(hospital_id)`
- **Columns:**
  - `doctor_name` (`VARCHAR(100)`, `NOT NULL`)
  - `specilization` (`VARCHAR(100)`, `NOT NULL DEFAULT 'general'`) *(note SQL spelling `specilization`)*
  - `phone` (`VARCHAR(10)`, `NOT NULL UNIQUE`, `CHECK (length(phone) = 10)`)
  - `email` (`VARCHAR(100)`, `NOT NULL UNIQUE`)
  - `experience` (`INT`, `NOT NULL DEFAULT 0`, `CHECK (experience >= 0)`)
  - `licence_number` (`VARCHAR(50)`, `NOT NULL UNIQUE`)
- **Frontend Route:** `/manage/doctors`
- **DRF Endpoints:**
  - `GET / POST /api/v1/doctors/`
  - `GET / PUT / PATCH / DELETE /api/v1/doctors/{id}/`

### 2.10 `staff`
- **Primary Key:** `staff_id` (`INT`, `AUTO_INCREMENT`)
- **Columns:**
  - `staff_name` (`VARCHAR(100)`, `NOT NULL`)
  - `gender` (`VARCHAR(10)`, `NOT NULL`, `CHECK (gender IN ('male','female','other'))`)
  - `phone` (`VARCHAR(10)`, `NOT NULL UNIQUE`, `CHECK (length(phone) = 10)`)
  - `email` (`VARCHAR(100)`, `NOT NULL UNIQUE`)
  - `address` (`VARCHAR(255)`, `NOT NULL`)
  - `role` (`VARCHAR(50)`, `NOT NULL DEFAULT 'helper'`)
  - `salary` (`DECIMAL(10,2)`, `NOT NULL DEFAULT 15000.00`, `CHECK (salary > 0)`)
- **Frontend Route:** `/manage/staff` (Admin Only)
- **DRF Endpoints:**
  - `GET / POST /api/v1/staff/`
  - `GET / PUT / PATCH / DELETE /api/v1/staff/{id}/`
  - *(Note: `/api/v1/staff/pending/` and `/api/v1/staff/{id}/status/` map to Django `auth_user`, not this HR table.)*

### 2.11 `blood_test`
- **Primary Key:** `test_id` (`INT`, `AUTO_INCREMENT`)
- **Foreign Keys:** `donation_id` → `blood_donation(donation_id)`, `donor_id` → `donor(donor_id)`
- **Columns:**
  - `blood_group` (`VARCHAR(5)`, `NOT NULL`)
  - `HIV_result` (`VARCHAR(20)`, `NOT NULL`)
  - `Hepatitis_result` (`VARCHAR(20)`, `NOT NULL`)
  - `malaria_result` (`VARCHAR(20)`, `NOT NULL`)
  - `test_date` (`DATE`, `NOT NULL`)
- **Frontend Route:** `/manage/blood_test`
- **DRF Endpoints:**
  - `GET / POST /api/v1/blood-tests/`
  - `GET / PUT / PATCH / DELETE /api/v1/blood-tests/{id}/`

### 2.12 `appointment`
- **Primary Key:** `appointment_id` (`INT`, `AUTO_INCREMENT`)
- **Foreign Keys:** `donor_id` → `donor(donor_id)`, `bank_id` → `blood_bank(bank_id)`
- **Columns:**
  - `appointment_date` (`DATE`, `NOT NULL`)
  - `appointment_time` (`TIME`, `NOT NULL`)
  - `purpose` (`VARCHAR(100)`, `NOT NULL`)
  - `appointment_status` (`VARCHAR(30)`, `NOT NULL`)
  - `remarks` (`VARCHAR(255)`, nullable)
- **Frontend Route:** `/manage/appointment`
- **DRF Endpoints:**
  - `GET / POST /api/v1/appointments/`
  - `GET / PUT / PATCH / DELETE /api/v1/appointments/{id}/`

---

## 3. Stored Procedures Mapping

| Stored Procedure | SQL Logic | Mapped DRF Endpoint | Notes |
|---|---|---|---|
| `GetDonorsByBloodGroup(blood_group1)` | Queries `blood_request` *(SQL bug: should query `donor`)* | `GET /api/v1/donors/by-blood-group/?blood_group=B%2B` | Fix underlying query in Django ORM/view to filter `donor` by `blood_group`. |
| `GetDonationsByDonor(id)` | `SELECT * FROM blood_donation WHERE donor_id = id` | `GET /api/v1/donors/{id}/donations/` | Also achievable via `GET /api/v1/blood-donations/?donor_id={id}`. |
| `GetRecipientsByHospital(id)` | `SELECT * FROM recipient WHERE hospital_id = id` | `GET /api/v1/hospitals/{id}/recipients/` | Also achievable via `GET /api/v1/recipients/?hospital_id={id}`. |
| `GetAvailableStockByBank(id)` | `SELECT bank_id, blood_group, units_available FROM blood_stock WHERE bank_id = id` | `GET /api/v1/blood-banks/{id}/stock/` | Also achievable via `GET /api/v1/blood-stock/?bank_id={id}`. |
