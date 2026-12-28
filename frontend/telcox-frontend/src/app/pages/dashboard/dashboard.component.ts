import { Component, OnInit, inject, ChangeDetectorRef, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ConsumoService } from '../../services/consumo.service';
import { AuthService } from '../../services/auth.service';
import { Consumo, Factura, Paquete } from '../../models/consumo.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  @ViewChild('contentScroll') contentScroll?: ElementRef<HTMLElement>;

  private consumoService = inject(ConsumoService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  clienteId: number | null = null;
  consumoData: Consumo | null = null;
  errorMessage: string = '';

  // Navegación
  vistaActual: 'inicio' | 'facturacion' | 'paquetes' = 'inicio';

  // Modal Cambio de Plan
  mostrarModal: boolean = false;
  mostrarExito: boolean = false;
  procesandoPlan: boolean = false;
  modalError: string = '';
  mensajeExito: string = '';
  planSeleccionado: Paquete | null = null;
  planesDisponibles: Paquete[] = [];

  // Modal Recargar Saldo
  mostrarModalRecarga: boolean = false;
  montoRecarga: number = 10;
  montosRapidos: number[] = [5, 10, 20, 50];
  procesandoRecarga: boolean = false;
  errorRecarga: string = '';

  // Facturación (filtros y pago)
  filtroEstado: 'TODAS' | 'PAGADO' | 'PENDIENTE' | 'VENCIDO' = 'TODAS';
  facturaAPagar: Factura | null = null;
  mostrarModalPago: boolean = false;
  procesandoPago: boolean = false;
  errorPago: string = '';

  // Notificación global temporal
  alertaGlobal: { tipo: 'success' | 'danger'; texto: string } | null = null;
  private alertaTimer: any = null;

  ngOnInit(): void {
    const sessionClienteId = localStorage.getItem('cliente_id');

    if (!sessionClienteId) {
      this.router.navigate(['/login']);
      return;
    }

    this.clienteId = Number(sessionClienteId);

    this.consumoService.getConsumoCliente(this.clienteId).subscribe({
      next: (data: Consumo) => {
        this.consumoData = data;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMessage = err.message;
        this.cdr.detectChanges();
      }
    });

    this.consumoService.getPaquetesDisponibles().subscribe({
      next: (paquetes: Paquete[]) => {
        this.planesDisponibles = paquetes;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar los paquetes', err);
      }
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  cambiarVista(vista: 'inicio' | 'facturacion' | 'paquetes'): void {
    this.vistaActual = vista;
    if (this.contentScroll?.nativeElement) {
      this.contentScroll.nativeElement.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private mostrarAlerta(tipo: 'success' | 'danger', texto: string): void {
    this.alertaGlobal = { tipo, texto };
    if (this.alertaTimer) {
      clearTimeout(this.alertaTimer);
    }
    this.alertaTimer = setTimeout(() => {
      this.alertaGlobal = null;
      this.cdr.detectChanges();
    }, 4500);
    this.cdr.detectChanges();
  }

  // Modal de Cambio de Plan
  abrirModal(paquetePreseleccionado?: Paquete): void {
    this.mostrarModal = true;
    this.mostrarExito = false;
    this.modalError = '';
    this.mensajeExito = '';
    this.planSeleccionado = paquetePreseleccionado || null;
  }

  cerrarModal(): void {
    this.mostrarModal = false;
    this.modalError = '';
    this.planSeleccionado = null;
    this.procesandoPlan = false;
  }

  solicitarCambio(paquete: Paquete): void {
    if (!this.clienteId || this.procesandoPlan) return;

    this.procesandoPlan = true;
    this.modalError = '';
    this.planSeleccionado = paquete;

    this.consumoService.cambiarPlan(this.clienteId, paquete.id).subscribe({
      next: (res) => {
        this.consumoData = res.consumo;
        this.mensajeExito = res.mensaje;
        this.mostrarExito = true;
        this.procesandoPlan = false;
        this.mostrarAlerta('success', res.mensaje);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.modalError = err.message;
        this.procesandoPlan = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Modal de Recarga de Saldo
  abrirModalRecarga(): void {
    this.mostrarModalRecarga = true;
    this.montoRecarga = 10;
    this.errorRecarga = '';
  }

  cerrarModalRecarga(): void {
    this.mostrarModalRecarga = false;
    this.errorRecarga = '';
    this.procesandoRecarga = false;
  }

  seleccionarMontoRapido(monto: number): void {
    this.montoRecarga = monto;
    this.errorRecarga = '';
  }

  confirmarRecarga(): void {
    if (!this.clienteId || this.procesandoRecarga) return;

    if (!this.montoRecarga || this.montoRecarga <= 0) {
      this.errorRecarga = 'Ingresa un monto mayor a $0.00.';
      return;
    }

    this.procesandoRecarga = true;
    this.errorRecarga = '';

    this.consumoService.recargarSaldo(this.clienteId, Number(this.montoRecarga)).subscribe({
      next: (res) => {
        this.consumoData = res.consumo;
        this.cerrarModalRecarga();
        this.mostrarAlerta('success', res.mensaje);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorRecarga = err.message;
        this.procesandoRecarga = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Modal de Pago de Factura
  abrirModalPago(factura: Factura): void {
    this.facturaAPagar = factura;
    this.errorPago = '';
    this.mostrarModalPago = true;
  }

  cerrarModalPago(): void {
    this.mostrarModalPago = false;
    this.facturaAPagar = null;
    this.errorPago = '';
    this.procesandoPago = false;
  }

  confirmarPago(usarSaldo: boolean): void {
    if (!this.facturaAPagar || this.procesandoPago) return;

    this.procesandoPago = true;
    this.errorPago = '';

    this.consumoService.pagarFactura(this.facturaAPagar.id, usarSaldo).subscribe({
      next: (res) => {
        this.consumoData = res.consumo;
        this.cerrarModalPago();
        this.mostrarAlerta('success', res.mensaje);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorPago = err.message;
        this.procesandoPago = false;
        this.cdr.detectChanges();
      }
    });
  }

  // Getters
  get clienteNombre(): string { return this.consumoData?.cliente_nombre || 'Cliente'; }
  get telefono(): string { return this.consumoData?.cliente_telefono || 'No registrado'; }
  get plan(): string { return this.consumoData?.paquete_nombre || 'Sin plan activo'; }
  get precioPlan(): string { return this.consumoData?.paquete_precio || '0.00'; }
  get saldo(): string { return this.consumoData?.saldo_actual || '0.00'; }
  get saldoNumerico(): number { return Number(this.consumoData?.saldo_actual || 0); }
  get fechaRegistro(): string { return this.consumoData?.fecha_registro || ''; }
  get facturas(): Factura[] { return this.consumoData?.facturas || []; }

  get facturasFiltradas(): Factura[] {
    if (this.filtroEstado === 'TODAS') return this.facturas;
    return this.facturas.filter(f => f.estado === this.filtroEstado);
  }

  get cantidadPendientes(): number {
    return this.facturas.filter(f => f.estado === 'PENDIENTE' || f.estado === 'VENCIDO').length;
  }

  get tieneVencidas(): boolean {
    return this.facturas.some(f => f.estado === 'VENCIDO');
  }

  get totalPagado(): number {
    return this.facturas
      .filter(f => f.estado === 'PAGADO')
      .reduce((acc, f) => acc + Number(f.monto), 0);
  }

  get totalPendiente(): number {
    return this.facturas
      .filter(f => f.estado === 'PENDIENTE' || f.estado === 'VENCIDO')
      .reduce((acc, f) => acc + Number(f.monto), 0);
  }

  get datosConsumidos(): string { return this.consumoData?.datos_consumidos_gb || '0'; }
  get datosLimite(): string { return this.consumoData?.limite_datos || '0'; }
  get porcentajeDatos(): number {
    if (!this.consumoData || Number(this.consumoData.limite_datos) === 0) return 0;
    const porcentaje = (Number(this.consumoData.datos_consumidos_gb) / Number(this.consumoData.limite_datos)) * 100;
    return porcentaje > 100 ? 100 : porcentaje;
  }

  get minutosConsumidos(): number { return this.consumoData?.minutos_consumidos || 0; }
  get minutosLimite(): number { return this.consumoData?.limite_minutos || 0; }
  get porcentajeMinutos(): number {
    if (!this.consumoData || this.consumoData.limite_minutos === 0) return 0;
    const porcentaje = (this.consumoData.minutos_consumidos / this.consumoData.limite_minutos) * 100;
    return porcentaje > 100 ? 100 : porcentaje;
  }

  puedePagarConSaldo(factura: Factura | null): boolean {
    if (!factura) return false;
    return this.saldoNumerico >= Number(factura.monto);
  }
}
