from django.db import connection
from rest_framework import status
from rest_framework.test import APITransactionTestCase

from authentication.models import User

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

UNMANAGED_MODELS = [
    Donor,
    Hospital,
    Recipient,
    BloodBank,
    BloodStock,
    BloodDonation,
    BloodRequest,
    BloodTransaction,
    Doctor,
    Staff,
    BloodTest,
    Appointment,
]


class BloodBankApiAndDatabaseTests(APITransactionTestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        existing_tables = set(connection.introspection.table_names())
        with connection.schema_editor() as schema_editor:
            for model in UNMANAGED_MODELS:
                if model._meta.db_table not in existing_tables:
                    schema_editor.create_model(model)

    def setUp(self):
        self.staff_user = User.objects.create_user(
            username="staff_user",
            email="staff@example.com",
            password="StaffPassword123!",
            role="staff",
            account_status="active",
        )
        self.admin_user = User.objects.create_user(
            username="admin_user",
            email="admin@example.com",
            password="AdminPassword123!",
            role="admin",
            account_status="active",
        )
        self.donor = Donor.objects.create(
            donor_id=101,
            name="Test Donor",
            age=24,
            blood_group="O+",
            phone="9999900001",
            city="Mumbai",
            email="donor101@example.com",
        )
        self.hospital = Hospital.objects.create(
            hospital_id=201,
            address="MG Road",
            city="Mumbai",
            phone="9999900002",
            register_number=1001,
            contact_person="Dr. Rao",
        )
        self.recipient = Recipient.objects.create(
            recipient_id=301,
            hospital=self.hospital,
            name="Test Recipient",
            age=30,
            blood_group="O+",
            phone="9999900003",
            city="Mumbai",
            gender="Male",
        )

    def tearDown(self):
        Recipient.objects.all().delete()
        Hospital.objects.all().delete()
        Donor.objects.all().delete()

    def test_health_endpoints(self):
        # Public liveness
        res = self.client.get("/api/health/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data, {"status": "ok"})

        # Protected DB health
        unauth_db = self.client.get("/api/health/database/")
        self.assertEqual(unauth_db.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.force_authenticate(user=self.staff_user)
        auth_db = self.client.get("/api/health/database/")
        self.assertEqual(auth_db.status_code, status.HTTP_200_OK)
        self.assertEqual(auth_db.data, {"status": "ok", "database": "connected"})

    def test_staff_rbac_and_dashboard(self):
        self.client.force_authenticate(user=self.staff_user)

        dash = self.client.get("/api/dashboard/")
        self.assertEqual(dash.status_code, status.HTTP_200_OK)
        self.assertEqual(dash.data["stats"]["donors"], 1)

        donors_res = self.client.get("/api/records/donors/")
        self.assertEqual(donors_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(donors_res.data["rows"]), 1)

        # Staff cannot view admin-only staff salary records
        staff_table_res = self.client.get("/api/records/staff/")
        self.assertEqual(staff_table_res.status_code, status.HTTP_403_FORBIDDEN)

        # Staff cannot create/mutate records
        create_res = self.client.post(
            "/api/records/donors/",
            {"donor_id": 102, "name": "Blocked", "blood_group": "A+"},
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_crud_and_mass_assignment_protection(self):
        self.client.force_authenticate(user=self.admin_user)

        # Unexpected field rejected
        bad_res = self.client.post(
            "/api/records/donors/",
            {"donor_id": 102, "name": "Valid", "blood_group": "A+", "is_superuser": True},
            format="json",
        )
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid create
        create_res = self.client.post(
            "/api/records/donors/",
            {"donor_id": 102, "name": "New Donor", "blood_group": "A+", "city": "Pune"},
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Donor.objects.filter(donor_id=102).count(), 1)

        # Update
        patch_res = self.client.patch(
            "/api/records/donors/102/",
            {"donor_id": 102, "name": "Updated Donor", "blood_group": "A+"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(Donor.objects.get(donor_id=102).name, "Updated Donor")

        # Delete
        del_res = self.client.delete("/api/records/donors/102/")
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertFalse(Donor.objects.filter(donor_id=102).exists())

    def test_foreign_key_relationship_preserved(self):
        self.assertEqual(self.recipient.hospital.hospital_id, 201)
