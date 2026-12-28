from django.urls import path
from .views import (
    CambiarPlanAPIView,
    ConsumoDetalleAPIView,
    LoginAPIView,
    PagarFacturaAPIView,
    PaquetesAPIView,
    RecargarSaldoAPIView,
)

urlpatterns = [
    path('consumo/<int:cliente_id>/', ConsumoDetalleAPIView.as_view(), name='consumo-detalle'),
    path('login/', LoginAPIView.as_view(), name='login'),
    path('paquetes/', PaquetesAPIView.as_view(), name='paquetes'),
    path('cambiar-plan/<int:cliente_id>/', CambiarPlanAPIView.as_view(), name='cambiar-plan'),
    path('pagar-factura/<int:factura_id>/', PagarFacturaAPIView.as_view(), name='pagar-factura'),
    path('recargar-saldo/<int:cliente_id>/', RecargarSaldoAPIView.as_view(), name='recargar-saldo'),
]
