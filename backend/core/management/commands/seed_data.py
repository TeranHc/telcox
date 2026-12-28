import os
from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand

from core.models import Cliente, HistorialFacturacion, Paquete, ServicioConsumo


class Command(BaseCommand):
    help = "Carga datos iniciales de forma idempotente para entorno local Docker."

    def handle(self, *args, **options):
        admin_username = os.environ.get("DJANGO_SUPERUSER_USERNAME", "teran")
        admin_password = os.environ.get("DJANGO_SUPERUSER_PASSWORD", "Teran1456823")
        admin_email = os.environ.get("DJANGO_SUPERUSER_EMAIL", "teran@telcox.local")

        user, created = User.objects.get_or_create(
            username=admin_username,
            defaults={
                "email": admin_email,
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created:
            user.set_password(admin_password)
            user.save()
            self.stdout.write(self.style.SUCCESS(f"Superusuario '{admin_username}' creado."))
        else:
            self.stdout.write(f"Superusuario '{admin_username}' ya existe.")

        paquetes_seed = [
            {
                "nombre": "Plan Básico 10GB",
                "limite_datos_gb": Decimal("10.00"),
                "limite_minutos": 250,
                "precio": Decimal("12.99"),
            },
            {
                "nombre": "Plan Plus 30GB",
                "limite_datos_gb": Decimal("30.00"),
                "limite_minutos": 600,
                "precio": Decimal("22.99"),
            },
            {
                "nombre": "Plan Ilimitado 100GB",
                "limite_datos_gb": Decimal("100.00"),
                "limite_minutos": 2000,
                "precio": Decimal("39.99"),
            },
        ]

        paquetes = []
        for data in paquetes_seed:
            paquete, p_created = Paquete.objects.get_or_create(
                nombre=data["nombre"],
                defaults={
                    "limite_datos_gb": data["limite_datos_gb"],
                    "limite_minutos": data["limite_minutos"],
                    "precio": data["precio"],
                },
            )
            paquetes.append(paquete)
            if p_created:
                self.stdout.write(self.style.SUCCESS(f"Paquete '{paquete.nombre}' creado."))

        cliente, c_created = Cliente.objects.get_or_create(
            usuario=user,
            defaults={
                "nombre_completo": "Kevin Johao Terán Rodríguez",
                "telefono": "0991234567",
            },
        )
        if c_created:
            self.stdout.write(self.style.SUCCESS(f"Cliente '{cliente.nombre_completo}' creado."))

        if not ServicioConsumo.objects.filter(cliente=cliente).exists():
            ServicioConsumo.objects.create(
                cliente=cliente,
                paquete=paquetes[1],
                saldo_actual=Decimal("18.50"),
                datos_consumidos_gb=Decimal("12.40"),
                minutos_consumidos=215,
            )
            self.stdout.write(self.style.SUCCESS("ServicioConsumo inicial creado."))

        if not HistorialFacturacion.objects.filter(cliente=cliente).exists():
            hoy = date.today()
            HistorialFacturacion.objects.bulk_create([
                HistorialFacturacion(
                    cliente=cliente,
                    monto=Decimal("22.99"),
                    fecha_emision=hoy - timedelta(days=60),
                    estado="PAGADO",
                ),
                HistorialFacturacion(
                    cliente=cliente,
                    monto=Decimal("22.99"),
                    fecha_emision=hoy - timedelta(days=30),
                    estado="PAGADO",
                ),
                HistorialFacturacion(
                    cliente=cliente,
                    monto=Decimal("22.99"),
                    fecha_emision=hoy,
                    estado="PENDIENTE",
                ),
            ])
            self.stdout.write(self.style.SUCCESS("HistorialFacturacion inicial creado."))

        self.stdout.write(self.style.SUCCESS("Seed completado correctamente."))
