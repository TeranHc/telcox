from decimal import Decimal, InvalidOperation

from django.contrib.auth import authenticate
from django.db import transaction
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Cliente, HistorialFacturacion, Paquete, ServicioConsumo


def build_consumo_payload(consumo):
    facturas = HistorialFacturacion.objects.filter(cliente=consumo.cliente).order_by('-fecha_emision', '-id')
    facturas_data = [
        {
            "id": factura.id,
            "monto": str(factura.monto),
            "fecha_emision": factura.fecha_emision.strftime('%Y-%m-%d'),
            "estado": factura.estado,
        }
        for factura in facturas
    ]
    return {
        "cliente_nombre": consumo.cliente.nombre_completo,
        "cliente_telefono": consumo.cliente.telefono,
        "fecha_registro": consumo.cliente.fecha_registro.isoformat(),
        "paquete_id": consumo.paquete.id,
        "paquete_nombre": consumo.paquete.nombre,
        "paquete_precio": str(consumo.paquete.precio),
        "saldo_actual": str(consumo.saldo_actual),
        "datos_consumidos_gb": str(consumo.datos_consumidos_gb),
        "limite_datos": str(consumo.paquete.limite_datos_gb),
        "minutos_consumidos": consumo.minutos_consumidos,
        "limite_minutos": consumo.paquete.limite_minutos,
        "facturas": facturas_data,
    }


class ConsumoDetalleAPIView(APIView):
    def get(self, request, cliente_id):
        try:
            consumo = ServicioConsumo.objects.select_related('cliente', 'paquete').get(cliente__id=cliente_id)
            return Response(build_consumo_payload(consumo))
        except ServicioConsumo.DoesNotExist:
            return Response({"error": "No se encontró información de consumo para este cliente"}, status=404)


class LoginAPIView(APIView):
    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')

        user = authenticate(username=username, password=password)

        if user is not None:
            try:
                cliente = Cliente.objects.get(usuario=user)
                return Response({
                    "mensaje": "Login exitoso",
                    "cliente_id": cliente.id,
                    "nombre": cliente.nombre_completo,
                })
            except Cliente.DoesNotExist:
                return Response({"error": "Este usuario no tiene un perfil de cliente asignado"}, status=403)
        return Response({"error": "Usuario o contraseña incorrectos"}, status=401)


class PaquetesAPIView(APIView):
    def get(self, request):
        paquetes_db = Paquete.objects.all().order_by('precio')
        paquetes_list = [
            {
                "id": p.id,
                "nombre": p.nombre,
                "datos": str(p.limite_datos_gb),
                "minutos": p.limite_minutos,
                "precio": str(p.precio),
            }
            for p in paquetes_db
        ]
        return Response(paquetes_list)


class CambiarPlanAPIView(APIView):
    def post(self, request, cliente_id):
        paquete_id = request.data.get('paquete_id')
        if not paquete_id:
            return Response({"error": "Debe seleccionar un paquete válido."}, status=400)

        try:
            consumo = ServicioConsumo.objects.select_related('cliente', 'paquete').get(cliente__id=cliente_id)
        except ServicioConsumo.DoesNotExist:
            return Response({"error": "No se encontró información de consumo para este cliente."}, status=404)

        try:
            nuevo_paquete = Paquete.objects.get(id=paquete_id)
        except Paquete.DoesNotExist:
            return Response({"error": "El paquete seleccionado no existe."}, status=404)

        if consumo.paquete_id == nuevo_paquete.id:
            return Response({"error": "Ya tienes activo este plan."}, status=400)

        consumo.paquete = nuevo_paquete
        consumo.save(update_fields=['paquete', 'fecha_actualizacion'])

        return Response({
            "mensaje": f"Plan actualizado correctamente a {nuevo_paquete.nombre}.",
            "consumo": build_consumo_payload(consumo),
        })


class PagarFacturaAPIView(APIView):
    def post(self, request, factura_id):
        usar_saldo = bool(request.data.get('usar_saldo', False))

        with transaction.atomic():
            try:
                factura = HistorialFacturacion.objects.select_for_update().select_related('cliente').get(id=factura_id)
            except HistorialFacturacion.DoesNotExist:
                return Response({"error": "La factura no existe."}, status=404)

            if factura.estado == 'PAGADO':
                return Response({"error": "Esta factura ya está pagada."}, status=400)

            try:
                consumo = ServicioConsumo.objects.select_for_update().select_related('cliente', 'paquete').get(
                    cliente=factura.cliente
                )
            except ServicioConsumo.DoesNotExist:
                return Response({"error": "No se encontró información de consumo para este cliente."}, status=404)

            if usar_saldo:
                if consumo.saldo_actual < factura.monto:
                    return Response(
                        {"error": f"Saldo insuficiente (${consumo.saldo_actual}). Recarga saldo o paga con otro método."},
                        status=400,
                    )
                consumo.saldo_actual -= factura.monto
                consumo.save(update_fields=['saldo_actual', 'fecha_actualizacion'])

            factura.estado = 'PAGADO'
            factura.save(update_fields=['estado'])

        return Response({
            "mensaje": f"Factura #TX-00{factura.id} pagada correctamente.",
            "consumo": build_consumo_payload(consumo),
        })


class RecargarSaldoAPIView(APIView):
    def post(self, request, cliente_id):
        raw_monto = request.data.get('monto')
        try:
            monto = Decimal(str(raw_monto))
        except (InvalidOperation, TypeError, ValueError):
            return Response({"error": "Ingrese un monto numérico válido."}, status=400)

        if monto <= 0 or monto > Decimal('1000.00'):
            return Response({"error": "El monto debe ser mayor a $0.00 y menor o igual a $1,000.00."}, status=400)

        with transaction.atomic():
            try:
                consumo = ServicioConsumo.objects.select_for_update().select_related('cliente', 'paquete').get(
                    cliente__id=cliente_id
                )
            except ServicioConsumo.DoesNotExist:
                return Response({"error": "No se encontró información de consumo para este cliente."}, status=404)

            consumo.saldo_actual += monto.quantize(Decimal('0.01'))
            consumo.save(update_fields=['saldo_actual', 'fecha_actualizacion'])

        return Response({
            "mensaje": f"Se recargaron ${monto.quantize(Decimal('0.01'))} correctamente.",
            "consumo": build_consumo_payload(consumo),
        })
