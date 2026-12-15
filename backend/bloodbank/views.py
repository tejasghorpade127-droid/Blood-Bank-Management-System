from datetime import date, timedelta
from django.db import DatabaseError, IntegrityError, connection
from django.db.models import Count, Max, Q, Sum
from django.db.models.functions import TruncMonth
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from authentication.permissions import IsActiveUser, IsAdminRole

from .models import (
    Appointment,
    BloodBank,
    BloodDonation,
    BloodRequest,
    BloodStock,
    BloodTest,
    BloodTransaction,
    Doctor,
    Donor,
    Hospital,
    Recipient,
    Staff,
)

BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]


def _stock_status(units: int) -> str:
    if units <= 0:
        return "Out of Stock"
    if units <= 5:
        return "Critical"
    if units <= 14:
        return "Low"
    return "Healthy"


def _field(key: str, label: str) -> dict:
    return {"key": key, "label": label}


def _form_field(
    key: str,
    label: str,
    field_type: str = "text",
    required: bool = False,
    options: list[str] | None = None,
) -> dict:
    return {
        "key": key,
        "label": label,
        "type": field_type,
        "required": required,
        "options": options or [],
    }


RECORD_CONFIGS = {
    "donors": {
        "model": Donor,
        "pk": "donor_id",
        "search": ["name", "blood_group", "phone", "city", "email"],
        "columns": [
            _field("id", "ID"),
            _field("name", "Name"),
            _field("age", "Age"),
            _field("bloodGroup", "Blood group"),
            _field("phone", "Phone"),
            _field("city", "City"),
            _field("email", "Email"),
        ],
        "serialize": lambda obj: {
            "id": obj.donor_id,
            "name": obj.name,
            "age": obj.age,
            "bloodGroup": obj.blood_group,
            "phone": obj.phone,
            "city": obj.city,
            "email": obj.email,
        },
        "fields": [
            _form_field("donor_id", "Donor Id", "number", True),
            _form_field("name", "Name", "text", True),
            _form_field("age", "Age", "number", False),
            _form_field("blood_group", "Blood Group", "select", True, BLOOD_GROUPS),
            _form_field("phone", "Phone", "text", False),
            _form_field("city", "City", "text", False),
            _form_field("email", "Email", "email", False),
        ],
    },
    "recipients": {
        "model": Recipient,
        "pk": "recipient_id",
        "search": ["name", "blood_group", "phone", "city", "gender"],
        "columns": [
            _field("id", "ID"),
            _field("name", "Name"),
            _field("age", "Age"),
            _field("bloodGroup", "Blood group"),
            _field("gender", "Gender"),
            _field("phone", "Phone"),
            _field("city", "City"),
            _field("hospitalId", "Hospital ID"),
        ],
        "serialize": lambda obj: {
            "id": obj.recipient_id,
            "hospitalId": obj.hospital_id,
            "name": obj.name,
            "age": obj.age,
            "bloodGroup": obj.blood_group,
            "phone": obj.phone,
            "city": obj.city,
            "gender": obj.gender,
        },
        "fields": [
            _form_field("recipient_id", "Recipient Id", "number", True),
            _form_field("hospital_id", "Hospital Id", "number", False),
            _form_field("name", "Name", "text", True),
            _form_field("age", "Age", "number", False),
            _form_field("blood_group", "Blood Group", "select", True, BLOOD_GROUPS),
            _form_field("phone", "Phone", "text", False),
            _form_field("city", "City", "text", False),
            _form_field("gender", "Gender", "select", True, ["Male", "Female", "Other"]),
        ],
    },
    "hospitals": {
        "model": Hospital,
        "pk": "hospital_id",
        "search": ["address", "city", "phone", "contact_person"],
        "columns": [
            _field("id", "ID"),
            _field("address", "Address"),
            _field("city", "City"),
            _field("phone", "Phone"),
            _field("registerNumber", "Registration"),
            _field("contactPerson", "Contact person"),
        ],
        "serialize": lambda obj: {
            "id": obj.hospital_id,
            "address": obj.address,
            "city": obj.city,
            "phone": obj.phone,
            "registerNumber": obj.register_number,
            "contactPerson": obj.contact_person,
        },
        "fields": [
            _form_field("hospital_id", "Hospital Id", "number", True),
            _form_field("address", "Address", "textarea", False),
            _form_field("city", "City", "text", False),
            _form_field("phone", "Phone", "text", False),
            _form_field("register_number", "Register Number", "number", False),
            _form_field("contact_person", "Contact Person", "text", False),
        ],
    },
    "blood_banks": {
        "model": BloodBank,
        "pk": "bank_id",
        "search": ["bank_name", "address", "city", "state", "phone", "email"],
        "columns": [
            _field("id", "ID"),
            _field("bankName", "Blood bank"),
            _field("address", "Address"),
            _field("city", "City"),
            _field("state", "State"),
            _field("phone", "Phone"),
            _field("email", "Email"),
        ],
        "serialize": lambda obj: {
            "id": obj.bank_id,
            "bankName": obj.bank_name,
            "address": obj.address,
            "city": obj.city,
            "state": obj.state,
            "phone": obj.phone,
            "email": obj.email,
        },
        "fields": [
            _form_field("bank_name", "Bank Name", "text", True),
            _form_field("address", "Address", "text", False),
            _form_field("city", "City", "text", False),
            _form_field("state", "State", "text", False),
            _form_field("phone", "Phone", "text", False),
            _form_field("email", "Email", "email", False),
        ],
    },
    "blood_stock": {
        "model": BloodStock,
        "pk": "stock_id",
        "search": ["blood_group", "component_type"],
        "columns": [
            _field("id", "ID"),
            _field("bankId", "Bank ID"),
            _field("bloodGroup", "Blood group"),
            _field("componentType", "Component"),
            _field("unitsAvailable", "Units"),
            _field("collectionDate", "Collected"),
            _field("expiryDate", "Expires"),
        ],
        "serialize": lambda obj: {
            "id": obj.stock_id,
            "bankId": obj.bank_id,
            "bloodGroup": obj.blood_group,
            "componentType": obj.component_type,
            "unitsAvailable": obj.units_available,
            "collectionDate": obj.collection_date.isoformat() if obj.collection_date else None,
            "expiryDate": obj.expiry_date.isoformat() if obj.expiry_date else None,
        },
        "fields": [
            _form_field("bank_id", "Bank Id", "number", False),
            _form_field("blood_group", "Blood Group", "select", True, BLOOD_GROUPS),
            _form_field("component_type", "Component Type", "text", False),
            _form_field("units_available", "Units Available", "number", False),
            _form_field("collection_date", "Collection Date", "date", False),
            _form_field("expiry_date", "Expiry Date", "date", False),
        ],
    },
    "blood_donation": {
        "model": BloodDonation,
        "pk": "donation_id",
        "search": ["blood_group", "donation_status"],
        "columns": [
            _field("id", "ID"),
            _field("donorId", "Donor ID"),
            _field("bankId", "Bank ID"),
            _field("donationDate", "Date"),
            _field("bloodGroup", "Blood group"),
            _field("quantity", "Quantity (ml)"),
            _field("hemoglobinLevel", "Hemoglobin"),
            _field("status", "Status"),
        ],
        "serialize": lambda obj: {
            "id": obj.donation_id,
            "donorId": obj.donor_id,
            "bankId": obj.bank_id,
            "donationDate": obj.donation_date.isoformat() if obj.donation_date else None,
            "bloodGroup": obj.blood_group,
            "quantity": obj.quantity,
            "hemoglobinLevel": obj.hemoglobin_level,
            "status": obj.donation_status,
        },
        "fields": [
            _form_field("donor_id", "Donor Id", "number", False),
            _form_field("bank_id", "Bank Id", "number", False),
            _form_field("donation_date", "Donation Date", "date", True),
            _form_field("blood_group", "Blood Group", "select", True, BLOOD_GROUPS),
            _form_field("quantity", "Quantity", "number", False),
            _form_field("hemoglobin_level", "Hemoglobin Level", "number", True),
            _form_field("donation_status", "Donation Status", "select", False, ["pending", "done"]),
        ],
    },
    "blood_request": {
        "model": BloodRequest,
        "pk": "request_id",
        "search": ["blood_group", "priority", "request_status"],
        "columns": [
            _field("id", "ID"),
            _field("recipientId", "Recipient ID"),
            _field("hospitalId", "Hospital ID"),
            _field("bloodGroup", "Blood group"),
            _field("requestDate", "Date"),
            _field("priority", "Priority"),
            _field("status", "Status"),
        ],
        "serialize": lambda obj: {
            "id": obj.request_id,
            "recipientId": obj.recipient_id,
            "hospitalId": obj.hospital_id,
            "bloodGroup": obj.blood_group,
            "requestDate": obj.request_date.isoformat() if obj.request_date else None,
            "priority": obj.priority,
            "status": obj.request_status,
        },
        "fields": [
            _form_field("recipient_id", "Recipient Id", "number", False),
            _form_field("hospital_id", "Hospital Id", "number", False),
            _form_field("blood_group", "Blood Group", "select", False, BLOOD_GROUPS),
            _form_field("request_date", "Request Date", "date", True),
            _form_field("priority", "Priority", "select", False, ["High", "Low"]),
            _form_field("request_status", "Request Status", "select", False, ["Pending", "Done"]),
        ],
    },
    "blood_transaction": {
        "model": BloodTransaction,
        "pk": "transaction_id",
        "search": ["transaction_type", "status"],
        "columns": [
            _field("id", "ID"),
            _field("requestId", "Request ID"),
            _field("stockId", "Stock ID"),
            _field("transactionDate", "Date"),
            _field("units", "Units"),
            _field("type", "Type"),
            _field("status", "Status"),
        ],
        "serialize": lambda obj: {
            "id": obj.transaction_id,
            "requestId": obj.request_id,
            "stockId": obj.stock_id,
            "transactionDate": obj.transaction_date.isoformat() if obj.transaction_date else None,
            "units": obj.units_issued,
            "type": obj.transaction_type,
            "status": obj.status,
        },
        "fields": [
            _form_field("request_id", "Request Id", "number", False),
            _form_field("stock_id", "Stock Id", "number", False),
            _form_field("transaction_date", "Transaction Date", "date", True),
            _form_field("units_issued", "Units Issued", "number", True),
            _form_field("transaction_type", "Transaction Type", "select", False, ["Donation", "Issue", "Transfer", "Return", "Discard"]),
            _form_field("status", "Status", "select", False, ["Pending", "Completed"]),
        ],
    },
    "doctors": {
        "model": Doctor,
        "pk": "doctor_id",
        "search": ["doctor_name", "specialization", "phone", "email", "licence_number"],
        "columns": [
            _field("id", "ID"),
            _field("name", "Doctor"),
            _field("specialization", "Specialization"),
            _field("hospitalId", "Hospital ID"),
            _field("phone", "Phone"),
            _field("email", "Email"),
            _field("experience", "Experience (years)"),
            _field("licenceNumber", "Licence"),
        ],
        "serialize": lambda obj: {
            "id": obj.doctor_id,
            "name": obj.doctor_name,
            "specialization": obj.specialization,
            "hospitalId": obj.hospital_id,
            "phone": obj.phone,
            "email": obj.email,
            "experience": obj.experience,
            "licenceNumber": obj.licence_number,
        },
        "fields": [
            _form_field("doctor_name", "Doctor Name", "text", True),
            _form_field("specialization", "Specialization", "text", True),
            _form_field("hospital_id", "Hospital Id", "number", False),
            _form_field("phone", "Phone", "text", True),
            _form_field("email", "Email", "email", True),
            _form_field("experience", "Experience", "number", True),
            _form_field("licence_number", "Licence Number", "text", True),
        ],
    },
    "staff": {
        "model": Staff,
        "pk": "staff_id",
        "adminOnly": True,
        "search": ["staff_name", "gender", "phone", "email", "role"],
        "columns": [
            _field("id", "ID"),
            _field("name", "Name"),
            _field("gender", "Gender"),
            _field("phone", "Phone"),
            _field("email", "Email"),
            _field("address", "Address"),
            _field("role", "Role"),
            _field("salary", "Salary"),
        ],
        "serialize": lambda obj: {
            "id": obj.staff_id,
            "name": obj.staff_name,
            "gender": obj.gender,
            "phone": obj.phone,
            "email": obj.email,
            "address": obj.address,
            "role": obj.role,
            "salary": float(obj.salary),
        },
        "fields": [
            _form_field("staff_name", "Staff Name", "text", True),
            _form_field("gender", "Gender", "select", True, ["male", "female", "other"]),
            _form_field("phone", "Phone", "text", True),
            _form_field("email", "Email", "email", True),
            _form_field("address", "Address", "text", True),
            _form_field("role", "Role", "text", True),
            _form_field("salary", "Salary", "number", True),
        ],
    },
    "blood_test": {
        "model": BloodTest,
        "pk": "test_id",
        "search": ["blood_group", "hiv_result", "hepatitis_result", "malaria_result"],
        "columns": [
            _field("id", "ID"),
            _field("donationId", "Donation ID"),
            _field("donorId", "Donor ID"),
            _field("bloodGroup", "Blood group"),
            _field("hivResult", "HIV"),
            _field("hepatitisResult", "Hepatitis"),
            _field("malariaResult", "Malaria"),
            _field("testDate", "Test date"),
        ],
        "serialize": lambda obj: {
            "id": obj.test_id,
            "donationId": obj.donation_id,
            "donorId": obj.donor_id,
            "bloodGroup": obj.blood_group,
            "hivResult": obj.hiv_result,
            "hepatitisResult": obj.hepatitis_result,
            "malariaResult": obj.malaria_result,
            "testDate": obj.test_date.isoformat() if obj.test_date else None,
        },
        "fields": [
            _form_field("donation_id", "Donation Id", "number", False),
            _form_field("donor_id", "Donor Id", "number", False),
            _form_field("blood_group", "Blood Group", "select", True, BLOOD_GROUPS),
            _form_field("hiv_result", "HIV Result", "select", True, ["Negative", "Positive"]),
            _form_field("hepatitis_result", "Hepatitis Result", "select", True, ["Negative", "Positive"]),
            _form_field("malaria_result", "Malaria Result", "select", True, ["Negative", "Positive"]),
            _form_field("test_date", "Test Date", "date", True),
        ],
    },
    "appointment": {
        "model": Appointment,
        "pk": "appointment_id",
        "search": ["purpose", "appointment_status", "remarks"],
        "columns": [
            _field("id", "ID"),
            _field("donorId", "Donor ID"),
            _field("bankId", "Bank ID"),
            _field("appointmentDate", "Date"),
            _field("appointmentTime", "Time"),
            _field("purpose", "Purpose"),
            _field("status", "Status"),
            _field("remarks", "Remarks"),
        ],
        "serialize": lambda obj: {
            "id": obj.appointment_id,
            "donorId": obj.donor_id,
            "bankId": obj.bank_id,
            "appointmentDate": obj.appointment_date.isoformat() if obj.appointment_date else None,
            "appointmentTime": obj.appointment_time.isoformat() if obj.appointment_time else None,
            "purpose": obj.purpose,
            "status": obj.appointment_status,
            "remarks": obj.remarks,
        },
        "fields": [
            _form_field("donor_id", "Donor Id", "number", False),
            _form_field("bank_id", "Bank Id", "number", False),
            _form_field("appointment_date", "Appointment Date", "date", True),
            _form_field("appointment_time", "Appointment Time", "time", True),
            _form_field("purpose", "Purpose", "text", True),
            _form_field("appointment_status", "Appointment Status", "select", True, ["Scheduled", "Completed", "Cancelled"]),
            _form_field("remarks", "Remarks", "text", False),
        ],
    },
}


class HealthCheckView(APIView):
    """GET /api/health/ - Public application liveness check."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"status": "ok"})


class DatabaseHealthCheckView(APIView):
    """GET /api/health/database/ - Protected MySQL connectivity check without exposing credentials."""

    permission_classes = [IsAuthenticated, IsActiveUser]

    def get(self, request):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
            return Response({"status": "ok", "database": "connected"})
        except DatabaseError:
            return Response(
                {"status": "error", "database": "unavailable"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )


class DashboardView(APIView):
    """GET /api/dashboard/ - Aggregated blood bank metrics and analytics."""

    permission_classes = [IsAuthenticated, IsActiveUser]

    def get(self, request):
        today = date.today()
        in_14_days = today + timedelta(days=14)

        donor_count = Donor.objects.count()
        bank_count = BloodBank.objects.count()
        valid_stock_q = Q(expiry_date__isnull=True) | Q(expiry_date__gte=today)
        units_total = (
            BloodStock.objects.filter(valid_stock_q).aggregate(total=Sum("units_available"))["total"]
            or 0
        )
        request_count = BloodRequest.objects.count()
        pending_requests = BloodRequest.objects.filter(request_status__iexact="pending").count()
        completed_donations = BloodDonation.objects.filter(
            Q(donation_status__iexact="done") | Q(donation_status__iexact="completed")
        ).count()
        expiring_units = (
            BloodStock.objects.filter(expiry_date__gte=today, expiry_date__lte=in_14_days)
            .aggregate(total=Sum("units_available"))["total"]
            or 0
        )

        stock_rows = (
            BloodStock.objects.values("blood_group")
            .annotate(
                total_stored=Sum("units_available"),
                last_updated=Max("collection_date"),
            )
        )
        valid_by_group = dict(
            BloodStock.objects.filter(valid_stock_q)
            .values_list("blood_group")
            .annotate(units=Sum("units_available"))
        )
        expiring_by_group = dict(
            BloodStock.objects.filter(expiry_date__gte=today, expiry_date__lte=in_14_days)
            .values_list("blood_group")
            .annotate(units=Sum("units_available"))
        )
        stock_map = {row["blood_group"]: row for row in stock_rows}

        stock = []
        for group in BLOOD_GROUPS:
            row = stock_map.get(group)
            units = int(valid_by_group.get(group) or 0)
            stock.append(
                {
                    "group": group,
                    "bloodGroup": group,
                    "units": units,
                    "totalStored": int((row or {}).get("total_stored") or 0),
                    "expiringSoon": int(expiring_by_group.get(group) or 0),
                    "lastUpdated": row["last_updated"].isoformat() if row and row["last_updated"] else None,
                    "status": _stock_status(units),
                }
            )

        critical_groups = sum(1 for item in stock if item["units"] <= 5)

        recent_donors = [
            {
                "id": d.donor_id,
                "name": d.name,
                "age": d.age,
                "bloodGroup": d.blood_group,
                "city": d.city,
                "phone": d.phone,
                "email": d.email,
            }
            for d in Donor.objects.order_by("-donor_id")[:12]
        ]

        monthly_donations = [
            {
                "month": row["month"].strftime("%Y-%m") if row["month"] else None,
                "donations": row["donations"],
                "volumeMl": int(row["volume_ml"] or 0),
            }
            for row in BloodDonation.objects.exclude(donation_date__isnull=True)
            .annotate(month=TruncMonth("donation_date"))
            .values("month")
            .annotate(donations=Count("donation_id"), volume_ml=Sum("quantity"))
            .order_by("month")[:12]
        ]

        requests_by_status = [
            {"status": row["request_status"] or "Pending", "count": row["count"]}
            for row in BloodRequest.objects.values("request_status").annotate(count=Count("request_id"))
        ]

        recent_donations = BloodDonation.objects.order_by("-donation_id")[:4]
        recent_requests = BloodRequest.objects.order_by("-request_id")[:4]
        recent_activity = (
            [
                {
                    "id": f"donor-{d['id']}",
                    "type": "donor",
                    "title": f"Donor registered: {d['name']}",
                    "meta": f"{d['bloodGroup']} · {d['city']}",
                    "date": None,
                }
                for d in recent_donors[:3]
            ]
            + [
                {
                    "id": f"donation-{d.donation_id}",
                    "type": "donation",
                    "title": f"Donation #{d.donation_id} ({d.blood_group})",
                    "meta": f"Status: {d.donation_status or 'Recorded'}",
                    "date": d.donation_date.isoformat() if d.donation_date else None,
                }
                for d in recent_donations
            ]
            + [
                {
                    "id": f"request-{r.request_id}",
                    "type": "request",
                    "title": f"Request #{r.request_id} ({r.blood_group})",
                    "meta": f"{r.priority or 'Normal'} · {r.request_status or 'Pending'}",
                    "date": r.request_date.isoformat() if r.request_date else None,
                }
                for r in recent_requests
            ]
        )[:8]

        return Response(
            {
                "stats": {
                    "donors": donor_count,
                    "banks": bank_count,
                    "units": int(units_total),
                    "requests": request_count,
                    "pendingRequests": pending_requests,
                    "completedDonations": completed_donations,
                    "expiringUnits": int(expiring_units),
                    "criticalGroups": critical_groups,
                },
                "stock": stock,
                "recentDonors": recent_donors,
                "analytics": {
                    "monthlyDonations": monthly_donations,
                    "requestsByStatus": requests_by_status,
                    "recentActivity": recent_activity,
                },
            }
        )


def _validate_and_extract_fields(payload: dict, config: dict) -> dict:
    if not isinstance(payload, dict):
        raise ValueError("Enter record values and try again.")

    allowed = {f["key"]: f for f in config["fields"]}
    unexpected = [k for k in payload.keys() if k not in allowed]
    if unexpected:
        raise ValueError(f'The field "{unexpected[0]}" cannot be added.')

    cleaned = {}
    for key, spec in allowed.items():
        raw = payload.get(key)
        val = raw.strip() if isinstance(raw, str) else raw
        blank = val is None or val == ""
        if blank:
            if spec["required"]:
                raise ValueError(f"{spec['label']} is required.")
            continue
        if spec["options"] and str(val) not in spec["options"]:
            raise ValueError(f"Choose a valid {spec['label'].lower()}.")
        if spec["type"] == "number":
            try:
                num = float(val) if key == "salary" else int(val)
            except (TypeError, ValueError) as exc:
                raise ValueError(f"{spec['label']} must be a valid number.") from exc
            cleaned[key] = num
        else:
            cleaned[key] = val

    if not cleaned:
        raise ValueError("Add at least one value to the record.")
    return cleaned


class RecordsCollectionView(APIView):
    """GET/POST /api/records/<page>/ - List or create records for a blood bank table."""

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsAdminRole()]
        return [IsAuthenticated(), IsActiveUser()]

    def get(self, request, page: str):
        config = RECORD_CONFIGS.get(page)
        if not config:
            return Response({"error": "Unknown management section."}, status=status.HTTP_404_NOT_FOUND)
        if config.get("adminOnly") and request.user.role != "admin":
            return Response(
                {"error": "Administrator access is required for this section."},
                status=status.HTTP_403_FORBIDDEN,
            )

        qs = config["model"].objects.all()
        search = (request.query_params.get("search") or "").strip()
        if search:
            q_obj = Q()
            for field_name in config["search"]:
                q_obj |= Q(**{f"{field_name}__icontains": search})
            qs = qs.filter(q_obj)

        qs = qs.order_by(f"-{config['pk']}")[:500]
        rows = [config["serialize"](obj) for obj in qs]
        return Response(
            {
                "columns": config["columns"],
                "rows": rows,
                "fields": config["fields"] if request.user.role == "admin" else [],
            }
        )

    def post(self, request, page: str):
        config = RECORD_CONFIGS.get(page)
        if not config:
            return Response({"error": "Unknown management section."}, status=status.HTTP_404_NOT_FOUND)

        try:
            cleaned = _validate_and_extract_fields(request.data, config)
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        try:
            config["model"].objects.create(**cleaned)
        except IntegrityError:
            return Response(
                {"error": "A record with duplicate or invalid linked values could not be saved."},
                status=status.HTTP_409_CONFLICT,
            )
        return Response({"message": "Record added successfully."}, status=status.HTTP_201_CREATED)


class RecordsDetailView(APIView):
    """PATCH/DELETE /api/records/<page>/<record_id>/ - Update or delete a record (admin only)."""

    permission_classes = [IsAuthenticated, IsAdminRole]

    def patch(self, request, page: str, record_id: int):
        config = RECORD_CONFIGS.get(page)
        if not config:
            return Response({"error": "Unknown management section."}, status=status.HTTP_404_NOT_FOUND)

        instance = config["model"].objects.filter(**{config["pk"]: record_id}).first()
        if not instance:
            return Response({"error": "Record not found."}, status=status.HTTP_404_NOT_FOUND)

        try:
            cleaned = _validate_and_extract_fields(request.data, config)
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        for key, value in cleaned.items():
            setattr(instance, key, value)
        try:
            instance.save()
        except IntegrityError:
            return Response(
                {"error": "A record with duplicate or invalid linked values could not be saved."},
                status=status.HTTP_409_CONFLICT,
            )
        return Response({"message": "Record updated successfully."})

    def delete(self, request, page: str, record_id: int):
        config = RECORD_CONFIGS.get(page)
        if not config:
            return Response({"error": "Unknown management section."}, status=status.HTTP_404_NOT_FOUND)

        instance = config["model"].objects.filter(**{config["pk"]: record_id}).first()
        if not instance:
            return Response({"error": "Record not found."}, status=status.HTTP_404_NOT_FOUND)

        try:
            instance.delete()
        except IntegrityError:
            return Response(
                {"error": "This record is linked to other records and cannot be deleted."},
                status=status.HTTP_409_CONFLICT,
            )
        return Response({"message": "Record deleted successfully."})
