import React, { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { VeriFactuInvoice, RepairOrder } from '../types';
import { BUSINESS_CONFIG } from '../data/initialData';
import { formatCurrency, formatDateTime } from '../utils/crypto';
import { PatternLock } from './workshop/PatternLock';

export interface PrintModalProps {
  type: 'TICKET_80MM' | 'RESGUARDO_80MM' | 'ETIQUETA_30X50MM';
  invoice?: VeriFactuInvoice;
  repairOrder?: RepairOrder;
  onClose: () => void;
}

export const PrintModal: React.FC<PrintModalProps> = ({
  type,
  invoice,
  repairOrder,
  onClose,
}) => {
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (invoice && qrCanvasRef.current) {
      QRCode.toCanvas(qrCanvasRef.current, invoice.qrPayload || invoice.numeroFactura, {
        width: 110,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' },
      }).catch(err => console.error(err));
    }
  }, [invoice]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      {/* Barra superior de acciones (no imprimible) */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between no-print bg-zinc-50 dark:bg-zinc-950">
          <div>
            <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-lg">
              {type === 'TICKET_80MM' && 'Vista Previa: Ticket Térmico 80mm'}
              {type === 'RESGUARDO_80MM' && 'Vista Previa: Resguardo Taller 80mm'}
              {type === 'ETIQUETA_30X50MM' && 'Vista Previa: Etiqueta Bandeja 30x50mm'}
            </h3>
            <p className="text-xs text-zinc-500">Formato preparado para impresora térmica directa</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 shadow-sm transition"
            >
              Imprimir
            </button>
            <button
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-xl"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Contenido imprimible */}
        <div className="p-6 overflow-y-auto bg-zinc-100 dark:bg-zinc-950 flex justify-center items-start">
          
          {/* TICKET DE VENTA 80MM */}
          {type === 'TICKET_80MM' && invoice && (
            <div
              id="thermal-ticket-80mm"
              className="bg-white text-black p-4 w-[80mm] min-h-[140mm] font-mono text-[11px] leading-tight shadow-md border border-zinc-300 print:shadow-none print:border-none print:w-[80mm] print:m-0"
            >
              <div className="text-center pb-2 border-b border-dashed border-black">
                <div className="font-black text-sm uppercase tracking-wider">{BUSINESS_CONFIG.nombreComercio}</div>
                <div className="text-[10px]">{BUSINESS_CONFIG.subtitulo}</div>
                <div className="text-[9px] mt-1">{BUSINESS_CONFIG.direccion}</div>
                <div className="text-[9px]">{BUSINESS_CONFIG.codigoPostal} {BUSINESS_CONFIG.ciudad} ({BUSINESS_CONFIG.provincia})</div>
                <div className="text-[9px]">CIF: {BUSINESS_CONFIG.cif} | Tel: {BUSINESS_CONFIG.telefono}</div>
              </div>

              <div className="my-2 text-[10px]">
                <div className="flex justify-between font-bold">
                  <span>{invoice.tipo === 'RECTIFICATIVA' ? 'FACTURA RECTIFICATIVA' : 'FACTURA SIMPLIFICADA'}</span>
                  <span>{invoice.numeroFactura}</span>
                </div>
                {invoice.facturaRectificada && (
                  <div className="text-red-600 font-bold text-[9px]">
                    Rectifica a: {invoice.facturaRectificada}
                  </div>
                )}
                <div className="flex justify-between text-zinc-600">
                  <span>Fecha:</span>
                  <span>{formatDateTime(invoice.fechaHora)}</span>
                </div>
                {invoice.cliente?.nombre && (
                  <div className="text-[9px] mt-1">
                    Cliente: {invoice.cliente.nombre} {invoice.cliente.nif ? `(${invoice.cliente.nif})` : ''}
                  </div>
                )}
              </div>

              {/* Líneas */}
              <div className="border-t border-b border-dashed border-black py-1.5 my-1 text-[10px]">
                <div className="grid grid-cols-12 font-bold mb-1">
                  <span className="col-span-6">Concepto</span>
                  <span className="col-span-2 text-center">Cant</span>
                  <span className="col-span-4 text-right">Total</span>
                </div>
                {invoice.lineas.map((linea, idx) => (
                  <div key={idx} className="grid grid-cols-12 py-0.5">
                    <span className="col-span-6 truncate">{linea.descripcion}</span>
                    <span className="col-span-2 text-center">{linea.cantidad}</span>
                    <span className="col-span-4 text-right">{formatCurrency(linea.subtotal)}</span>
                  </div>
                ))}
              </div>

              {/* Desglose impuestos */}
              <div className="space-y-0.5 text-[10px] pt-1">
                <div className="flex justify-between">
                  <span>Base Imponible (21%):</span>
                  <span>{formatCurrency(invoice.baseImponible)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cuota IVA (21%):</span>
                  <span>{formatCurrency(invoice.cuotaIva)}</span>
                </div>
                <div className="flex justify-between text-sm font-black border-t border-black pt-1 my-1">
                  <span>TOTAL:</span>
                  <span>{formatCurrency(invoice.total)}</span>
                </div>
                <div className="flex justify-between text-[9px] text-zinc-700">
                  <span>Forma de pago:</span>
                  <span className="font-bold">{invoice.metodoPago}</span>
                </div>
                {invoice.importeEntregado !== undefined && (
                  <>
                    <div className="flex justify-between text-[9px]">
                      <span>Entregado:</span>
                      <span>{formatCurrency(invoice.importeEntregado)}</span>
                    </div>
                    <div className="flex justify-between text-[9px]">
                      <span>Cambio:</span>
                      <span>{formatCurrency(invoice.cambioDevuelto || 0)}</span>
                    </div>
                  </>
                )}
              </div>

              {/* Huella VeriFactu */}
              <div className="mt-3 pt-2 border-t border-dashed border-black text-center">
                <div className="text-[8px] font-bold tracking-tight">SISTEMA VERIFACTU BIZKAIA / ESTADO</div>
                <div className="text-[7px] text-zinc-700 break-all leading-none my-1">
                  HASH: {invoice.hashActual.slice(0, 32)}...
                </div>
                <div className="flex justify-center my-1">
                  <canvas ref={qrCanvasRef} className="mx-auto" />
                </div>
                <div className="text-[7px] text-zinc-600">
                  Documento tributario inalterable encadenado criptográficamente (SHA-256).
                </div>
              </div>

              {/* Garantía legal y pie */}
              <div className="mt-2 pt-1 border-t border-dashed border-black text-[8px] text-center text-zinc-700">
                <p>Garantía de reparaciones: 12 meses en baterías y 3 meses en resto de componentes.</p>
                <p className="font-bold mt-1">¡Gracias por confiar en Alltek Bilbao!</p>
              </div>
            </div>
          )}

          {/* RESGUARDO DE DEPÓSITO DE TALLER 80MM */}
          {type === 'RESGUARDO_80MM' && repairOrder && (
            <div
              id="thermal-repair-deposit-80mm"
              className="bg-white text-black p-4 w-[80mm] min-h-[150mm] font-mono text-[11px] leading-tight shadow-md border border-zinc-300 print:shadow-none print:border-none print:w-[80mm] print:m-0"
            >
              <div className="text-center pb-2 border-b border-dashed border-black">
                <div className="font-black text-sm uppercase">{BUSINESS_CONFIG.nombreComercio}</div>
                <div className="text-[10px] font-bold">RESGUARDO DE ENTRADA EN TALLER</div>
                <div className="text-[9px]">{BUSINESS_CONFIG.direccion} - Tel: {BUSINESS_CONFIG.telefono}</div>
              </div>

              <div className="my-2 text-[10px] space-y-1">
                <div className="flex justify-between font-black text-xs">
                  <span>Nº ORDEN:</span>
                  <span>{repairOrder.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Fecha de entrada:</span>
                  <span>{formatDateTime(repairOrder.fechaEntrada)}</span>
                </div>
                <div className="border-t border-zinc-300 pt-1">
                  <div><strong>Cliente:</strong> {repairOrder.clienteNombre}</div>
                  <div><strong>Teléfono:</strong> {repairOrder.clienteTelefono}</div>
                </div>
              </div>

              <div className="p-1.5 bg-zinc-50 border border-zinc-300 rounded text-[10px] my-2">
                <div><strong>Dispositivo:</strong> {repairOrder.dispositivo}</div>
                <div className="text-[9px] font-mono"><strong>IMEI:</strong> {repairOrder.imei}</div>
                <div><strong>Servicio:</strong> {repairOrder.servicioNombre}</div>
                <div><strong>Calidad pieza:</strong> <span className="font-bold uppercase">{repairOrder.calidad}</span></div>
                {repairOrder.pinDesbloqueo && (
                  <div><strong>PIN Acceso:</strong> {repairOrder.pinDesbloqueo}</div>
                )}
              </div>

              {/* Patrón visual si existe */}
              {repairOrder.patronDesbloqueo && repairOrder.patronDesbloqueo.length > 0 && (
                <div className="flex flex-col items-center my-1 py-1 bg-zinc-50 border border-dashed border-zinc-300">
                  <div className="text-[8px] font-bold uppercase mb-0.5">Patrón de Desbloqueo</div>
                  <PatternLock value={repairOrder.patronDesbloqueo} readOnly size={100} />
                </div>
              )}

              {/* Checklist de entrada */}
              <div className="text-[8px] border border-zinc-300 p-1 my-1">
                <div className="font-bold border-b border-zinc-200 pb-0.5">CHECKLIST ENTRADA:</div>
                <div className="grid grid-cols-2 gap-x-1 pt-0.5">
                  <div>Enciende: <strong>{repairOrder.checklist.encendido ? 'SÍ' : 'NO'}</strong></div>
                  <div>Táctil: <strong>{repairOrder.checklist.tactilOk ? 'SÍ' : 'NO'}</strong></div>
                  <div>Cámaras: <strong>{repairOrder.checklist.camaraOk ? 'SÍ' : 'NO'}</strong></div>
                  <div>Mojado/Humedad: <strong>{repairOrder.checklist.mojado ? 'SÍ' : 'NO'}</strong></div>
                </div>
                {repairOrder.checklist.notasVisuales && (
                  <div className="text-[7.5px] text-zinc-600 mt-0.5 italic">
                    Obs: {repairOrder.checklist.notasVisuales}
                  </div>
                )}
              </div>

              {/* Económico */}
              <div className="border-t border-b border-dashed border-black py-1 my-1 text-[10px]">
                <div className="flex justify-between">
                  <span>Presupuesto acordado:</span>
                  <span className="font-bold">{formatCurrency(repairOrder.precioAcordado)}</span>
                </div>
                <div className="flex justify-between text-emerald-800">
                  <span>Señal / A cuenta:</span>
                  <span>- {formatCurrency(repairOrder.senalPagada)}</span>
                </div>
                <div className="flex justify-between text-xs font-black pt-1 border-t border-zinc-200">
                  <span>PENDIENTE DE PAGO:</span>
                  <span>{formatCurrency(repairOrder.importePendiente)}</span>
                </div>
              </div>

              {/* Condiciones legales */}
              <div className="text-[7px] text-zinc-600 leading-tight space-y-0.5 my-2">
                <p>1. Presente este resguardo imprescindible para la retirada del terminal.</p>
                <p>2. Garantía legal: 12 meses en baterías y 3 meses en resto de intervenciones contra defecto de pieza o mano de obra.</p>
                <p>3. Los dispositivos no retirados pasados 6 meses generarán gastos de custodia según Ley de Ordenación del Comercio Minorista.</p>
              </div>

              <div className="mt-4 pt-4 border-t border-zinc-400 text-center">
                <div className="text-[8px]">Firma de conformidad del cliente:</div>
                <div className="h-7"></div>
              </div>
            </div>
          )}

          {/* ETIQUETA ADHESIVA DE BANDEJA DE TALLER 30X50MM */}
          {type === 'ETIQUETA_30X50MM' && repairOrder && (
            <div
              id="thermal-label-30x50mm"
              className="bg-white text-black p-2 w-[50mm] h-[30mm] font-sans text-[8px] leading-none shadow-md border border-zinc-300 flex flex-col justify-between overflow-hidden print:shadow-none print:border-none print:w-[50mm] print:h-[30mm] print:m-0"
            >
              <div className="flex justify-between items-start border-b border-black pb-0.5">
                <div>
                  <div className="font-black text-[9px] uppercase tracking-tight">{repairOrder.id}</div>
                  <div className="font-bold text-[8px] truncate max-w-[28mm]">{repairOrder.clienteNombre}</div>
                </div>
                <div className="text-right">
                  <span className="text-[7px] font-black uppercase bg-black text-white px-1 py-0.2 rounded">
                    {repairOrder.calidad}
                  </span>
                  <div className="text-[6.5px] text-zinc-700 mt-0.5">{repairOrder.clienteTelefono}</div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 my-0.5">
                <div className="flex-1 truncate">
                  <div className="font-extrabold text-[8.5px] truncate">{repairOrder.dispositivo}</div>
                  <div className="text-[7px] truncate text-zinc-800">{repairOrder.servicioNombre}</div>
                  <div className="text-[6px] font-mono text-zinc-600">IMEI: ...{repairOrder.imei.slice(-6)}</div>
                  {repairOrder.pinDesbloqueo && (
                    <div className="text-[7px] font-bold text-blue-700">PIN: {repairOrder.pinDesbloqueo}</div>
                  )}
                </div>

                {repairOrder.patronDesbloqueo && repairOrder.patronDesbloqueo.length > 0 && (
                  <div className="shrink-0 scale-75 origin-right">
                    <PatternLock value={repairOrder.patronDesbloqueo} readOnly size={50} />
                  </div>
                )}
              </div>

              {/* Código de barras simulado / numérico */}
              <div className="border-t border-black pt-0.5 flex justify-between items-center text-[6px]">
                <span className="font-mono tracking-widest uppercase">||| | |||| | |||</span>
                <span className="font-bold">PENDIENTE: {formatCurrency(repairOrder.importePendiente)}</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
