export type PaymentMethod = 'EFECTIVO' | 'TARJETA' | 'BIZUM';

export type QualityType = 'COMPATIBLE' | 'ORIGINAL';

export type RepairStatus = 
  | 'DIAGNOSTICO_PENDIENTE'
  | 'ESPERANDO_PIEZA'
  | 'EN_REPARACION'
  | 'LISTO_RECOGER'
  | 'ENTREGADO';

export interface RepairChecklist {
  encendido: boolean;
  camaraOk: boolean;
  tactilOk: boolean;
  mojado: boolean;
  sonidoOk: boolean;
  cargaOk: boolean;
  notasVisuales?: string;
}

export interface WorkshopService {
  id: string;
  sku: string;
  nombre: string;
  dispositivo: string;
  tipo: 'PANTALLA' | 'BATERIA' | 'CONECTOR' | 'DIAGNOSTICO' | 'OTRO';
  precioCompatible: number;
  precioOriginal: number;
  duracionMin: number;
  repuestoCompatibleSku?: string;
  repuestoOriginalSku?: string;
}

export interface ProductStockItem {
  id: string;
  sku: string;
  nombre: string;
  categoria: 'ACCESORIO' | 'REPUESTO';
  subcategoria: 'PROTECTOR' | 'FUNDA' | 'CARGA' | 'AUDIO' | 'PANTALLA' | 'BATERIA' | 'CONECTOR';
  precioVenta: number; // IVA incluido
  precioCoste: number;
  stock: number;
  stockMinimo: number;
  unidad: 'ud' | 'lámina';
  ubicacion: string;
}

export interface RepairOrder {
  id: string; // ej: 'ORD-2026-0042'
  clienteNombre: string;
  clienteTelefono: string; // Ej: 600123456
  dispositivo: string; // ej: 'iPhone 13'
  imei: string;
  servicioId: string;
  servicioNombre: string;
  calidad: QualityType;
  precioAcordado: number;
  senalPagada: number;
  importePendiente: number;
  estado: RepairStatus;
  patronDesbloqueo?: number[]; // [0,1,2,5,8] para matriz 3x3 de 0 a 8
  pinDesbloqueo?: string;
  checklist: RepairChecklist;
  repuestoSkuAsociado?: string;
  repuestoDescontado: boolean;
  fechaEntrada: string; // ISO
  fechaListo?: string;
  fechaEntrega?: string;
  garantiaMeses: 3 | 12;
  notasTecnico?: string;
}

export interface CartItem {
  id: string;
  sku: string;
  nombre: string;
  tipo: 'PRODUCTO' | 'SERVICIO' | 'REPARACION_COBRO';
  precioUnitario: number; // IVA incluido
  cantidad: number;
  descuentoPorcentaje?: number;
  repairOrderId?: string;
  subtotal: number;
}

export interface VeriFactuInvoice {
  id: string;
  numeroFactura: string; // F-2026-0001 o R-2026-0001
  tipo: 'SIMPLIFICADA' | 'RECTIFICATIVA';
  facturaRectificada?: string;
  motivoRectificacion?: string;
  fechaHora: string; // ISO
  cliente?: {
    nombre: string;
    telefono?: string;
    nif?: string;
  };
  lineas: {
    sku: string;
    descripcion: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
  }[];
  baseImponible: number;
  tipoIva: number; // 21
  cuotaIva: number;
  total: number;
  metodoPago: PaymentMethod;
  importeEntregado?: number;
  cambioDevuelto?: number;
  hashAnterior: string;
  hashActual: string;
  payloadFirmado: string;
  qrPayload: string;
}

export interface CashDenomination {
  valor: number;
  label: string;
  esBillete: boolean;
  cantidad: number;
}

export interface CashRegisterShift {
  id: string;
  fechaApertura: string;
  fondoCajaInicial: number;
  totalVentasTienda: {
    efectivo: number;
    tarjeta: number;
    bizum: number;
  };
  totalReparaciones: {
    efectivo: number;
    tarjeta: number;
    bizum: number;
  };
  totalSenales: {
    efectivo: number;
    tarjeta: number;
    bizum: number;
  };
  totalGastosRetiros: number;
  cerrado: boolean;
  fechaCierre?: string;
  desgloseEfectivoCierre?: Record<number, number>;
  totalEfectivoFisico?: number;
  totalEfectivoEsperado?: number;
  descuadre?: number;
}

export interface BusinessConfig {
  nombreComercio: string;
  subtitulo: string;
  cif: string;
  direccion: string;
  codigoPostal: string;
  ciudad: string;
  provincia: string;
  telefono: string;
  telefonoWhatsapp: string;
  email: string;
  horarioSemana: string;
  horarioSabados: string;
  garantiaBateriaMeses: number;
  garantiaGeneralMeses: number;
}
