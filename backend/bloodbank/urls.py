from django.urls import path

from authentication.views import PendingStaffListView, StaffStatusUpdateView

from .views import (
    DashboardView,
    DatabaseHealthCheckView,
    HealthCheckView,
    RecordsCollectionView,
    RecordsDetailView,
)

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="health-check"),
    path("health/database/", DatabaseHealthCheckView.as_view(), name="health-database"),
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("records/<str:page>/", RecordsCollectionView.as_view(), name="records-collection"),
    path("records/<str:page>/<int:record_id>/", RecordsDetailView.as_view(), name="records-detail"),
    path("staff/pending/", PendingStaffListView.as_view(), name="staff-pending"),
    path("staff/<int:user_id>/status/", StaffStatusUpdateView.as_view(), name="staff-status"),
]
