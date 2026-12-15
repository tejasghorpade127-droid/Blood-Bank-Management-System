import os
from django.core.management.base import BaseCommand, CommandError
from authentication.models import User


class Command(BaseCommand):
    help = "Create or update the local administrator user from ADMIN_USERNAME and ADMIN_PASSWORD in .env."

    def handle(self, *args, **options):
        username = (os.environ.get("ADMIN_USERNAME") or "TT1").strip()
        password = os.environ.get("ADMIN_PASSWORD") or ""

        if not password or password.strip().lower().startswith(("change_me", "replace_with_")):
            raise CommandError(
                "Set ADMIN_PASSWORD in .env to a non-placeholder password before running ensure_admin."
            )

        user, created = User.objects.get_or_create(
            username=username,
            defaults={
                "full_name": "LifeLine Administrator",
                "role": User.ROLE_ADMIN,
                "account_status": User.STATUS_ACTIVE,
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
            },
        )
        user.full_name = user.full_name or "LifeLine Administrator"
        user.role = User.ROLE_ADMIN
        user.account_status = User.STATUS_ACTIVE
        user.is_staff = True
        user.is_superuser = True
        user.is_active = True
        user.set_password(password)
        user.save()

        action = "Created" if created else "Updated"
        self.stdout.write(self.style.SUCCESS(f'{action} admin user "{username}".'))
