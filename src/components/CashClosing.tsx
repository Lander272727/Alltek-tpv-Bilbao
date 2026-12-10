import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDateTime } from '../utils/crypto';
import {
  Coins,
  Calculator,
  Lock,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Printer,
  TrendingUp,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '../data/initialData';

export const CashClosing: React.FC = () => {
  const { shift, closeShiftWithBlindCount, openNewShift } = useApp();

  // Denominaciones oficiales del Euro (€)
  const euroDenominations = [
    { valor: 500, label: 'Billete 500 €', esBillete: true },
    { valor: 200, label: 'Billete 200 €', esBillete: true },
    { valor: 100, label: 'Billete 100 €', esBillete: true },
    { valor: 50, label: 'Billete 50 €', esBillete: true },
    { valor: 20, label: 'Billete 20 €', esBillete: true },
    { valor: 10, label: 'Billete 10 €', esBillete: true },
    { valor: 5, label: 'Billete 5 €', esBillete: true },
    { valor: 2, label: 'Moneda 2 €', esBillete: false },
    { valor: 1, label: 'Moneda 1 €', esBillete: false },
    { valor: 0.50, label: 'Moneda 0,50 €', esBillete: false },
    { valor: 0.20, label: 'Moneda 0,20 €', esBillete: false },
    { valor: 0.10, label: 'Moneda 0,10 €', esBillete: false },
    { valor: 0.05, label: 'Moneda 0,05 €', esBillete: false },
    { valor: 0.02, label: 'Moneda 0,02 €', esBillete: false },
    { valor: 0.01, label: 'Moneda 0,01 €', esBillete: false },
  ];

  // Estado del conteo ciego
  const [counts, setCounts] = useState<Record<number, number>>(() => {
    const init: Record<number, number> = {};
    euroDenominations.forEach(d => {
      init[d.valor] = 0;
    });
    return init;
  });

  const [newFondoCaja, setNewFondoCaja] = useState('150.00');

  const handleCountChange = (valor: number, qty: number) => {
    setCounts(prev => ({
      ...prev,
      [valor]: Math.max(0, qty || 0),
    }));
  };

  // Cálculo total físico
  const totalFisicoContado = Object.entries(counts).reduce((acc, [valStr, qty]) => {
    return acc + parseFloat(valStr) * qty;
  }, 0);

  // Totales teóricos
  const totalEfectivoVentas = shift.totalVentasTienda.efectivo;
  const totalEfectivoReparaciones = shift.totalReparaciones.efectivo;
  const totalEfectivoSenales = shift.totalSenales.efectivo;

  const totalEfectivoEsperado =
    shift.fondoCajaInicial +
    totalEfectivoVentas +
    totalEfectivoReparaciones +
    totalEfectivoSenales -
    shift.totalGastosRetiros;

  const totalTarjeta =
    shift.totalVentasTienda.tarjeta +
    shift.totalReparaciones.tarjeta +
    shift.totalSenales.tarjeta;

  const totalBizum =
    shift.totalVentasTienda.bizum +
    shift.totalReparaciones.bizum +
    shift.totalSenales.bizum;

  const totalGlobalFacturado =
    totalEfectivoVentas +
    totalEfectivoReparaciones +
    totalEfectivoSenales +
    totalTarjeta +
    totalBizum;

  const descuadre = Number((totalFisicoContado - totalEfectivoEsperado).toFixed(2));

  const handleExecuteClose = () => {
    if (confirm('¿Confirmas el cierre definitivo de la caja del turno con el conteo ciego realizado?')) {
      closeShiftWithBlindCount(counts);
    }
  };

  const handleOpenShift = () => {
    const fondo = parseFloat(newFondoCaja) || 150;
    openNewShift(fondo);
    // Reiniciar contadores
    const resetCounts: Record<number, number> = {};
    euroDenominations.forEach(d => (resetCounts[d.valor] = 0));
    setCounts(resetCounts);
  };

  return (
    <div className="flex flex-col gap-6 h-full max-w-6xl mx-auto w-full">
      {/* Cabecera Informe Z */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Coins className="w-6 h-6 text-emerald-600" />
            <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-100">
              Arqueo y Cierre de Caja (Informe Z)
            </h2>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Turno actual: {shift.id} — Apertura: {formatDateTime(shift.fechaApertura)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {shift.cerrado ? (
            <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-xl text-xs font-black flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> TURNO CERRADO
            </span>
          ) : (
            <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 rounded-xl text-xs font-black flex items-center gap-1.5 animate-pulse">
              ● TURNO ACTIVO
            </span>
          )}
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-900 dark:text-zinc-100 rounded-xl text-xs font-black flex items-center gap-1.5 transition"
          >
            <Printer className="w-4 h-4" /> Imprimir Z (80mm)
          </button>
        </div>
      </div>

      {/* Tarjetas Resumen Financiero del Turno */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Fondo Inicial */}
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
          <div className="text-xs font-bold text-zinc-500">Fondo Inicial de Caja</div>
          <div className="text-2xl font-black text-zinc-900 dark:text-zinc-100 font-mono mt-1">
            {formatCurrency(shift.fondoCajaInicial)}
          </div>
          <div className="text-[10px] text-zinc-400 mt-1">Cambio de apertura en gaveta</div>
        </div>

        {/* Total Facturado */}
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
          <div className="text-xs font-bold text-zinc-500">Total Ingresos Turno</div>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400 font-mono mt-1">
            {formatCurrency(totalGlobalFacturado)}
          </div>
          <div className="text-[10px] text-zinc-400 mt-1">Ventas + Taller + Señales</div>
        </div>

        {/* Efectivo Teórico */}
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
          <div className="text-xs font-bold text-zinc-500">Efectivo Teórico en Gaveta</div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
            {formatCurrency(totalEfectivoEsperado)}
          </div>
          <div className="text-[10px] text-zinc-400 mt-1">Fondo + cobros efectivo</div>
        </div>

        {/* Medios Electrónicos */}
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
          <div className="text-xs font-bold text-zinc-500">Cobros Electrónicos</div>
          <div className="text-lg font-black text-zinc-900 dark:text-zinc-100 font-mono mt-1 flex justify-between">
            <span>TPV: {formatCurrency(totalTarjeta)}</span>
            <span>Bizum: {formatCurrency(totalBizum)}</span>
          </div>
          <div className="text-[10px] text-zinc-400 mt-1">Verificado en terminal bancario</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Columna Izquierda: Conteo Ciego Monedas y Billetes (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800 mb-4">
            <div>
              <h3 className="font-black text-base text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-600" /> Conteo Ciego de Efectivo
              </h3>
              <p className="text-xs text-zinc-500">
                Introduce el número físico de piezas en el cajón para verificar descuadres.
              </p>
            </div>
          </div>

          {/* Grid de Denominaciones */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pr-1">
            {euroDenominations.map(d => {
              const count = counts[d.valor] || 0;
              const subtotal = count * d.valor;

              return (
                <div
                  key={d.valor}
                  className={`p-2.5 rounded-2xl border transition ${
                    count > 0
                      ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-400'
                      : 'bg-zinc-50 dark:bg-zinc-800/40 border-zinc-200 dark:border-zinc-700/60'
                  }`}
                >
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="font-bold text-zinc-700 dark:text-zinc-300">{d.label}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      disabled={shift.cerrado}
                      value={count === 0 ? '' : count}
                      placeholder="0"
                      onChange={e => handleCountChange(d.valor, parseInt(e.target.value) || 0)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-center font-bold text-sm"
                    />
                  </div>

                  <div className="mt-1.5 text-right font-mono text-[11px] font-black text-zinc-600 dark:text-zinc-400">
                    {formatCurrency(subtotal)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Columna Derecha: Comparativa de Descuadre y Cierre (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
            <h3 className="font-black text-base text-zinc-900 dark:text-zinc-100">
              Balance y Verificación de Caja
            </h3>

            <div className="space-y-3 bg-zinc-50 dark:bg-zinc-800/40 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-700/60 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">Efectivo Teórico en Sistema:</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(totalEfectivoEsperado)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Efectivo Físico Contado:</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400 text-sm">
                  {formatCurrency(totalFisicoContado)}
                </span>
              </div>

              {/* Resultado Descuadre */}
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                <span className="font-bold text-sm">Descuadre de Caja:</span>
                <div
                  className={`px-3 py-1.5 rounded-xl font-mono text-base font-black flex items-center gap-1.5 ${
                    descuadre === 0
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : descuadre > 0
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                      : 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                  }`}
                >
                  {descuadre === 0 ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertCircle className="w-4 h-4" />
                  )}
                  {descuadre > 0 ? `+${formatCurrency(descuadre)} (Sobrante)` : descuadre < 0 ? `${formatCurrency(descuadre)} (Faltante)` : '0,00 € (Exacto)'}
                </div>
              </div>
            </div>

            {/* Botón de Cierre */}
            {!shift.cerrado ? (
              <button
                onClick={handleExecuteClose}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white font-black text-sm rounded-2xl shadow-md transition flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" /> Cerrar Caja Definitiva (Informe Z)
              </button>
            ) : (
              <div className="space-y-3 pt-2">
                <div className="p-3 bg-zinc-100 dark:bg-zinc-800 rounded-2xl text-xs text-zinc-600 dark:text-zinc-400 text-center font-medium">
                  Este turno quedó cerrado el {shift.fechaCierre && formatDateTime(shift.fechaCierre)}.
                </div>

                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    placeholder="150.00"
                    value={newFondoCaja}
                    onChange={e => setNewFondoCaja(e.target.value)}
                    className="w-28 px-3 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-xl text-xs font-mono font-bold text-center"
                  />
                  <button
                    onClick={handleOpenShift}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition"
                  >
                    <RotateCcw className="w-4 h-4" /> Abrir Nuevo Turno
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PLANTILLA DE INFORME Z TÉRMICO 80MM (Visible solo al imprimir) */}
      <div className="print-only font-mono text-[10px] w-[80mm] p-2 leading-tight">
        <div className="text-center pb-2 border-b border-black">
          <div className="font-black text-sm uppercase">{BUSINESS_CONFIG.nombreComercio}</div>
          <div className="text-[10px] font-bold">INFORME Z — CIERRE DE CAJA DIARIO</div>
          <div className="text-[8px]">{BUSINESS_CONFIG.direccion} - Tel: {BUSINESS_CONFIG.telefono}</div>
        </div>

        <div className="my-2 space-y-1">
          <div>Turno: <strong>{shift.id}</strong></div>
          <div>Apertura: {formatDateTime(shift.fechaApertura)}</div>
          {shift.fechaCierre && <div>Cierre: {formatDateTime(shift.fechaCierre)}</div>}
        </div>

        <div className="border-t border-b border-dashed border-black py-1 my-1 space-y-0.5">
          <div className="flex justify-between">
            <span>Fondo Inicial:</span>
            <span>{formatCurrency(shift.fondoCajaInicial)}</span>
          </div>
          <div className="flex justify-between">
            <span>Ventas Tienda (Efectivo):</span>
            <span>{formatCurrency(totalEfectivoVentas)}</span>
          </div>
          <div className="flex justify-between">
            <span>Cobros Taller (Efectivo):</span>
            <span>{formatCurrency(totalEfectivoReparaciones)}</span>
          </div>
          <div className="flex justify-between">
            <span>Señales / Anticipos:</span>
            <span>{formatCurrency(totalEfectivoSenales)}</span>
          </div>
          <div className="flex justify-between font-bold border-t border-black pt-1">
            <span>EFECTIVO TEÓRICO:</span>
            <span>{formatCurrency(totalEfectivoEsperado)}</span>
          </div>
          <div className="flex justify-between font-bold">
            <span>EFECTIVO FÍSICO CONTEO:</span>
            <span>{formatCurrency(shift.totalEfectivoFisico || totalFisicoContado)}</span>
          </div>
          <div className="flex justify-between font-black text-xs">
            <span>DESCUADRE:</span>
            <span>{formatCurrency(shift.descuadre !== undefined ? shift.descuadre : descuadre)}</span>
          </div>
        </div>

        <div className="border-b border-dashed border-black pb-1 mb-1 space-y-0.5">
          <div className="font-bold">COBROS ELECTRÓNICOS:</div>
          <div className="flex justify-between">
            <span>Tarjeta / Datáfono:</span>
            <span>{formatCurrency(totalTarjeta)}</span>
          </div>
          <div className="flex justify-between">
            <span>Bizum Profesional:</span>
            <span>{formatCurrency(totalBizum)}</span>
          </div>
          <div className="flex justify-between font-black border-t border-black pt-0.5">
            <span>TOTAL FACTURADO:</span>
            <span>{formatCurrency(totalGlobalFacturado)}</span>
          </div>
        </div>

        <div className="text-center text-[8px] pt-4 border-t border-black">
          Firma del Responsable de Turno:
          <div className="h-8"></div>
        </div>
      </div>
    </div>
  );
};
