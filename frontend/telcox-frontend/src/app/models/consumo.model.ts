//consumo.model.ts
export interface Factura {
  id: number;
  monto: string;
  fecha_emision: string;
  estado: 'PAGADO' | 'PENDIENTE' | 'VENCIDO';
}

export interface Consumo {
  cliente_nombre: string;
  cliente_telefono: string;
  fecha_registro: string;
  paquete_id?: number;
  paquete_nombre: string;
  paquete_precio: string;
  saldo_actual: string;
  datos_consumidos_gb: string;
  limite_datos: string;
  minutos_consumidos: number;
  limite_minutos: number;
  facturas: Factura[];
}

export interface Paquete {
  id: number;
  nombre: string;
  datos: string;
  minutos: number | string;
  precio: string;
}

export interface AccionResponse {
  mensaje: string;
  consumo: Consumo;
}
