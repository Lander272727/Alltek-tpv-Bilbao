import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/crypto';
import {
  Boxes,
  AlertTriangle,
  FileSpreadsheet,
  Plus,
  Minus,
  CheckCircle,
  Copy,
  Printer,
} from 'lucide-react';
import { ProductStockItem } from '../types';

export const InventoryManager: React.FC = () => {
  const { products, updateStock, repairOrders } = useApp();

  const [filterType, setFilterType] = useState<'TODOS' | 'ACCESORIO' | 'REPUESTO' | 'BAJO_STOCK'>('TODOS');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [copiedSuccess, setCopiedSuccess] = useState(false);

  // Filtrado de productos
  const filteredProducts = products.filter(p => {
    const matchSearch =
      p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.ubicacion.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchSearch) return false;

    if (filterType === 'ACCESORIO') return p.categoria === 'ACCESORIO';
    if (filterType === 'REPUESTO') return p.categoria === 'REPUESTO';
    if (filterType === 'BAJO_STOCK') return p.stock <= p.stockMinimo;
    return true;
  });

  const lowStockCount = products.filter(p => p.stock <= p.stockMinimo).length;

  // Repuestos requeridos por órdenes en estado ESPERANDO_PIEZA
  const waitingOrders = repairOrders.filter(o => o.estado === 'ESPERANDO_PIEZA');

  // Generar lista de pedido a proveedor
  const supplierOrderItems = products
    .filter(p => p.stock <= p.stockMinimo || waitingOrders.some(o => o.repuestoSkuAsociado === p.sku))
    .map(p => {
      const neededForRepairs = waitingOrders.filter(o => o.repuestoSkuAsociado === p.sku).length;
      const suggestedQty = Math.max(p.stockMinimo * 2 - p.stock, 0) + neededForRepairs;
      return {
        product: p,
        suggestedQty: Math.max(1, suggestedQty),
        subtotalCoste: suggestedQty * p.precioCoste,
        reason: neededForRepairs > 0 ? `Bajo mínimos + ${neededForRepairs} reparaciones esperando` : 'Bajo stock de seguridad',
      };
    });

  const totalSupplierCost = supplierOrderItems.reduce((acc, curr) => acc + curr.subtotalCoste, 0);

  const handleCopySupplierOrder = () => {
    const text =
      `PEDIDO DE REPOSICIÓN ALLTEK BILBAO\n` +
      `Alameda de Recalde 47, Bilbao - Tel: 944 10 83 64\n` +
      `Fecha: ${new Date().toLocaleDateString('es-ES')}\n\n` +
      supplierOrderItems
        .map(i => `- [${i.product.sku}] ${i.product.nombre} -> Pedir: ${i.suggestedQty} ${i.product.unidad}s (Coste est: ${formatCurrency(i.subtotalCoste)})`)
        .join('\n') +
      `\n\nTotal Estimado: ${formatCurrency(totalSupplierCost)}`;

    navigator.clipboard.writeText(text);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2500);
  };

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Barra Superior de Control */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center shrink-0">
            <Boxes className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-zinc-900 dark:text-zinc-100">
              Gestión de Doble Almacén
            </h2>
            <p className="text-xs text-zinc-500">
              Tienda Mostrador (Accesorios) vs. Repuestos Internos de Taller
            </p>
          </div>
        </div>

        {/* Acciones & Botón Pedido Proveedor */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={() => setIsSupplierModalOpen(true)}
            className="w-full md:w-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center justify-center gap-2 transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Generar Pedido a Proveedor ({supplierOrderItems.length})
          </button>
        </div>
      </div>

      {/* Filtros y Buscador */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex gap-2 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-2xl w-full sm:w-auto overflow-x-auto">
          {(['TODOS', 'ACCESORIO', 'REPUESTO', 'BAJO_STOCK'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setFilterType(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                filterType === tab
                  ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {tab === 'TODOS'
                ? 'Todos los Artículos'
                : tab === 'ACCESORIO'
                ? 'Tienda Mostrador'
                : tab === 'REPUESTO'
                ? 'Repuestos Taller'
                : `Bajo Mínimos (${lowStockCount})`}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Filtrar por SKU, nombre o estantería..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full sm:w-72 px-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs"
        />
      </div>

      {/* Tabla de Artículos */}
      <div className="flex-1 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">SKU / Referencia</th>
                <th className="px-4 py-3">Nombre del Artículo</th>
                <th className="px-4 py-3">Familia</th>
                <th className="px-4 py-3">Ubicación</th>
                <th className="px-4 py-3 text-right">PVP (IVA Inc)</th>
                <th className="px-4 py-3 text-right">Coste</th>
                <th className="px-4 py-3 text-center">Stock Actual</th>
                <th className="px-4 py-3 text-center">Mínimo</th>
                <th className="px-4 py-3 text-center">Ajuste Rápido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 font-medium">
              {filteredProducts.map(p => {
                const isLow = p.stock <= p.stockMinimo;

                return (
                  <tr
                    key={p.id}
                    className={`hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition ${
                      isLow ? 'bg-red-50/30 dark:bg-red-950/20' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-mono font-bold text-zinc-900 dark:text-zinc-100">
                      {p.sku}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">{p.nombre}</div>
                      <div className="text-[10px] text-zinc-400">{p.subcategoria}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          p.categoria === 'REPUESTO'
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}
                      >
                        {p.categoria === 'REPUESTO' ? 'Taller Interno' : 'Tienda Mostrador'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 font-mono text-[11px]">
                      {p.ubicacion}
                    </td>
                    <td className="px-4 py-3 text-right font-black text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(p.precioVenta)}
                    </td>
                    <td className="px-4 py-3 text-right text-zinc-500 font-mono">
                      {formatCurrency(p.precioCoste)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black ${
                          isLow
                            ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400 ring-1 ring-red-500/30'
                            : 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {isLow && <AlertTriangle className="w-3 h-3 text-red-500" />}
                        {p.stock} {p.unidad}s
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-zinc-400 font-mono">
                      {p.stockMinimo}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl p-0.5">
                        <button
                          onClick={() => updateStock(p.sku, -1)}
                          className="w-6 h-6 flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-white dark:hover:bg-zinc-700 rounded-lg transition"
                          title="Restar 1"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => updateStock(p.sku, 1)}
                          className="w-6 h-6 flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-white dark:hover:bg-zinc-700 rounded-lg transition"
                          title="Sumar 1"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Generador de Pedido a Proveedor */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <div>
                <h3 className="text-lg font-black text-zinc-900 dark:text-zinc-100">
                  Pedido Consolidado a Proveedores
                </h3>
                <p className="text-xs text-zinc-500">
                  Calculado automáticamente según stock bajo mínimos y piezas pendientes en taller
                </p>
              </div>
              <button
                onClick={() => setIsSupplierModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 text-lg"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {supplierOrderItems.length === 0 ? (
                <div className="text-center py-10 text-zinc-400">
                  <CheckCircle className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
                  <p className="font-bold">Todos los almacenes cuentan con stock óptimo</p>
                </div>
              ) : (
                supplierOrderItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-200 dark:border-zinc-700 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">
                        {item.product.nombre}
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono">
                        SKU: {item.product.sku} | Stock Actual: {item.product.stock} (Mín: {item.product.stockMinimo})
                      </div>
                      <div className="text-[10px] text-indigo-600 dark:text-indigo-400 mt-0.5">
                        {item.reason}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-black text-indigo-600 dark:text-indigo-400">
                        Pedir: {item.suggestedQty} {item.product.unidad}s
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        Coste: {formatCurrency(item.subtotalCoste)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pie con Totales y Botones de Copiar / Imprimir */}
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <div className="text-xs text-zinc-500">Coste de Reposición Estimado:</div>
                <div className="text-xl font-black text-zinc-900 dark:text-zinc-100 font-mono">
                  {formatCurrency(totalSupplierCost)}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleCopySupplierOrder}
                  className="px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                >
                  <Copy className="w-4 h-4" />
                  {copiedSuccess ? '¡Copiado!' : 'Copiar Texto'}
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-xs flex items-center gap-1.5 transition"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Orden
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
