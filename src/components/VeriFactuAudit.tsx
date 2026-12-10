import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDateTime } from '../utils/crypto';
import {
  ShieldCheck,
  FileText,
  AlertTriangle,
  RotateCcw,
  CheckCircle,
  Hash,
  Link as LinkIcon,
  Printer,
  Lock,
} from 'lucide-react';
import { VeriFactuInvoice } from '../types';
import { PrintModal } from './PrintModal';

export const VeriFactuAudit: React.FC = () => {
  const { invoices, createRectificativeInvoice, verifyChainIntegrity } = useApp();

  const [verificationResult, setVerificationResult] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  const [isVerifying, setIsVerifying] = useState(false);
  const [selectedInvoiceForPrint, setSelectedInvoiceForPrint] = useState<VeriFactuInvoice | null>(null);
  const [rectifyingInvoiceId, setRectifyingInvoiceId] = useState<string | null>(null);
  const [rectifyReason, setRectifyReason] = useState('Devolución o desistimiento comercial');
  const [isProcessingRect, setIsProcessingRect] = useState(false);

  const handleVerify = async () => {
    setIsVerifying(true);
    try {
      const res = await verifyChainIntegrity();
      setVerificationResult(res);
    } catch {
      setVerificationResult({ valid: false, message: 'Fallo al computar los hashes SHA-256.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCreateRectificative = async () => {
    if (!rectifyingInvoiceId) return;
    try {
      setIsProcessingRect(true);
      const rectInv = await createRectificativeInvoice(rectifyingInvoiceId, rectifyReason);
      setRectifyingInvoiceId(null);
      setSelectedInvoiceForPrint(rectInv);
    } catch (err: unknown) {
      alert((err as Error).message || 'Error al emitir factura rectificativa');
    } finally {
      setIsProcessingRect(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Cabecera VeriFactu */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-black text-zinc-900 dark:text-zinc-100">
                Auditoría Criptográfica VeriFactu
              </h2>
              <span className="px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 rounded-full text-[10px] font-black uppercase">
                SHA-256 Web Crypto
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              Registro inalterable con encadenamiento criptográfico estricto. Prohibido el borrado de facturas emitidas.
            </p>
          </div>
        </div>

        {/* Botón de Comprobación Matemática */}
        <button
          onClick={handleVerify}
          disabled={isVerifying}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center gap-2 transition active:scale-95 cursor-pointer"
        >
          <CheckCircle className="w-4 h-4" />
          {isVerifying ? 'Verificando firmas...' : 'Verificar Integridad de Cadena'}
        </button>
      </div>

      {/* Banner de Resultado de Verificación */}
      {verificationResult && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 ${
            verificationResult.valid
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-900 dark:text-red-200'
          }`}
        >
          {verificationResult.valid ? (
            <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-6 h-6 text-red-600 shrink-0" />
          )}
          <div className="text-xs font-semibold">{verificationResult.message}</div>
        </div>
      )}

      {/* Visualización de la Cadena de Facturas */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        <div className="text-xs font-bold text-zinc-500 px-1 uppercase tracking-wider">
          Secuencia de Bloques Criptográficos ({invoices.length} Documentos Emitidos)
        </div>

        {invoices.map((inv, idx) => {
          const isRect = inv.tipo === 'RECTIFICATIVA';

          return (
            <div
              key={inv.id}
              className={`p-4 bg-white dark:bg-zinc-900 rounded-3xl border transition shadow-xs flex flex-col gap-3 ${
                isRect
                  ? 'border-amber-300 dark:border-amber-800/80 bg-amber-50/20'
                  : 'border-zinc-200 dark:border-zinc-800'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                      isRect
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    }`}
                  >
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-sm text-zinc-900 dark:text-zinc-100">
                        {inv.numeroFactura}
                      </span>
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                          isRect
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                        }`}
                      >
                        {inv.tipo}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Fecha emisión: {formatDateTime(inv.fechaHora)} | Pago: <strong>{inv.metodoPago}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-mono text-base font-black text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(inv.total)}
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      Base: {formatCurrency(inv.baseImponible)} + IVA 21%: {formatCurrency(inv.cuotaIva)}
                    </div>
                  </div>

                  {/* Acciones */}
                  <button
                    onClick={() => setSelectedInvoiceForPrint(inv)}
                    className="p-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 rounded-xl"
                    title="Imprimir Ticket Térmico 80mm con QR"
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  {!isRect && (
                    <button
                      onClick={() => setRectifyingInvoiceId(inv.id)}
                      className="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-amber-100 hover:text-amber-800 dark:hover:bg-amber-950 text-zinc-600 dark:text-zinc-300 rounded-xl text-xs font-bold transition flex items-center gap-1"
                      title="Emitir Factura Rectificativa / Abono"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Abono
                    </button>
                  )}
                </div>
              </div>

              {/* Detalle de Conceptos */}
              <div className="bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-700/60 text-xs space-y-1">
                {inv.lineas.map((linea, lIdx) => (
                  <div key={lIdx} className="flex justify-between items-center text-zinc-700 dark:text-zinc-300">
                    <span className="truncate pr-2">
                      {linea.cantidad}x {linea.descripcion}
                    </span>
                    <span className="font-mono font-bold whitespace-nowrap">
                      {formatCurrency(linea.subtotal)}
                    </span>
                  </div>
                ))}
                {inv.facturaRectificada && (
                  <div className="text-[10px] text-amber-700 dark:text-amber-400 font-bold pt-1 border-t border-zinc-200 dark:border-zinc-700">
                    Rectifica a: {inv.facturaRectificada} — Motivo: {inv.motivoRectificacion}
                  </div>
                )}
              </div>

              {/* Sellado Criptográfico Encadenado */}
              <div className="bg-zinc-100/80 dark:bg-zinc-950 p-2.5 rounded-2xl font-mono text-[9.5px] space-y-1 border border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-1 text-zinc-500">
                  <LinkIcon className="w-3 h-3 text-zinc-400 shrink-0" />
                  <span className="truncate">
                    Hash Anterior: <strong className="text-zinc-700 dark:text-zinc-300">{inv.hashAnterior}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <Hash className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    Hash SHA-256 Documento: <strong>{inv.hashActual}</strong>
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Emisión Factura Rectificativa */}
      {rectifyingInvoiceId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-black text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-amber-600" /> Emitir Factura Rectificativa
              </h3>
              <button
                onClick={() => setRectifyingInvoiceId(null)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Conforme a la normativa tributaria VeriFactu, las facturas emitidas no pueden eliminarse. Se generará un documento en serie `R-2026-XXXX` con signo negativo encadenado al último hash.
            </p>

            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Motivo de la Rectificación:
              </label>
              <textarea
                rows={3}
                value={rectifyReason}
                onChange={e => setRectifyReason(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                onClick={() => setRectifyingInvoiceId(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreateRectificative}
                disabled={isProcessingRect}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center gap-1.5"
              >
                {isProcessingRect ? 'Firmando Abono...' : 'Emitir Factura Rectificativa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Impresión Térmica */}
      {selectedInvoiceForPrint && (
        <PrintModal
          type="TICKET_80MM"
          invoice={selectedInvoiceForPrint}
          onClose={() => setSelectedInvoiceForPrint(null)}
        />
      )}
    </div>
  );
};
