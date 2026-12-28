import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { AccionResponse, Consumo, Paquete } from '../models/consumo.model';

@Injectable({
  providedIn: 'root'
})
export class ConsumoService {
  private http = inject(HttpClient);

  private baseUrl = 'http://127.0.0.1:8000/api';

  getConsumoCliente(clienteId: number): Observable<Consumo> {
    return this.http.get<Consumo>(`${this.baseUrl}/consumo/${clienteId}/`).pipe(
      catchError(this.handleError)
    );
  }

  getPaquetesDisponibles(): Observable<Paquete[]> {
    return this.http.get<Paquete[]>(`${this.baseUrl}/paquetes/`).pipe(
      catchError(this.handleError)
    );
  }

  cambiarPlan(clienteId: number, paqueteId: number): Observable<AccionResponse> {
    return this.http.post<AccionResponse>(`${this.baseUrl}/cambiar-plan/${clienteId}/`, {
      paquete_id: paqueteId
    }).pipe(
      catchError(this.handleError)
    );
  }

  pagarFactura(facturaId: number, usarSaldo: boolean): Observable<AccionResponse> {
    return this.http.post<AccionResponse>(`${this.baseUrl}/pagar-factura/${facturaId}/`, {
      usar_saldo: usarSaldo
    }).pipe(
      catchError(this.handleError)
    );
  }

  recargarSaldo(clienteId: number, monto: number): Observable<AccionResponse> {
    return this.http.post<AccionResponse>(`${this.baseUrl}/recargar-saldo/${clienteId}/`, {
      monto
    }).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: any) {
    console.error('Error en el API:', error);
    const serverMessage = error?.error?.error;
    return throwError(() => new Error(serverMessage || 'No se pudo completar la operación. Intente más tarde.'));
  }
}
