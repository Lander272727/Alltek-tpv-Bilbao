import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/crypto';
import { Search, Sparkles, Trash2, CreditCard, Banknote, Smartphone, CheckCircle, Tag, ShoppingCart } from 'lucide-react';
import { PaymentMethod, VeriFactuInvoice } from '../types';
import { PrintModal } from './PrintModal';

export const PosCounter: React.FC = () => {
  const {
    products,
    services,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    addHydrogelUpsell,
    processCheckout,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'TODOS' | 'ACCESORIOS' | 'REPARACIONES'>('TODOS');
  const [searchTerm, setSearchTerm] = useState('');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('EFECTIVO');
  const [cashGiven, setCashGiven] = useState<string>('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [lastIssuedInvoice, setLastIssuedInvoice] = useState<VeriFactuInvoice | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Comprobar si hay servicios en el carrito para mostrar el banner de Upselling (Venta Cruzada)
  const hasRepairInCart = cart.some(i => i.tipo === 'SERVICIO' || i.tipo === 'REPARACION_COBRO');
  const hasHydrogelInCart = cart.some(i => i.sku === 'ACC-HIDRO-01');

  // Filtrado de catálogo
  const filteredProducts = products.filter(p => {
    if (activeTab === 'REPARACIONES') return false;
    const matchSearch =
      p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    return matchSearch && p.categoria === 'ACCESORIO';
  });

  const filteredServices = services.filter(s => {
    if (activeTab === 'ACCESORIOS') return false;
    return (
      s.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.dispositivo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.sku.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const totalCart = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const baseImponible = Number((totalCart / 1.21).toFixed(2));
  const cuotaIva = Number((totalCart - baseImponible).toFixed(2));

  const numericCashGiven = parseFloat(cashGiven) || 0;
  const changeDue = Math.max(0, numericCashGiven - totalCart);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (selectedMethod === 'EFECTIVO' && numericCashGiven < totalCart && numericCashGiven > 0) {
      alert('El importe entregado es inferior al total a cobrar.');
      return;
    }

    try {
      setIsProcessing(true);
      const invoice = await processCheckout({
        metodoPago: selectedMethod,
        importeEntregado: selectedMethod === 'EFECTIVO' ? (numericCashGiven || totalCart) : undefined,
        cliente: customerName ? { nombre: customerName, telefono: customerPhone } : undefined,
      });
      setLastIssuedInvoice(invoice);
      setIsCheckoutOpen(false);
      setCashGiven('');
      setCustomerName('');
      setCustomerPhone('');
    } catch (err: unknown) {
      alert((err as Error).message || 'Error al procesar el cobro');
    } finally {
      setIsProcessing(false);
    }
  };

  const quickCashButtons = [5, 10, 20, 50, 100];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
      {/* Columna Izquierda: Catálogo y Buscador (7 cols) */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        {/* Barra de Filtros y Búsqueda */}
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl shadow-xs border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Buscar por artículo, modelo o SKU..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500 text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="flex gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl w-full sm:w-auto">
            {(['TODOS', 'ACCESORIOS', 'REPARACIONES'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === tab
                    ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {tab === 'TODOS' ? 'Todo' : tab === 'ACCESORIOS' ? 'Tienda / Accesorios' : 'Taller / Tarifas'}
              </button>
            ))}
          </div>
        </div>

        {/* Listado / Grid de Artículos */}
        <div className="flex-1 overflow-y-auto max-h-[calc(100vh-220px)] space-y-4 pr-1">
          {/* Sección Accesorios */}
          {filteredProducts.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-1">
                <Tag className="w-4 h-4 text-zinc-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Accesorios Mostrador ({filteredProducts.length})
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredProducts.map(p => (
                  <button
                    key={p.id}
                    onClick={() =>
                      addToCart({
                        id: 'CART-' + p.id + '-' + Date.now(),
                        sku: p.sku,
                        nombre: p.nombre,
                        tipo: 'PRODUCTO',
                        precioUnitario: p.precioVenta,
                        cantidad: 1,
                      })
                    }
                    className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-blue-500 dark:hover:border-blue-500 rounded-2xl text-left transition shadow-xs hover:shadow-md flex flex-col justify-between group active:scale-98"
                  >
                    <div>
                      <div className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">{p.sku}</div>
                      <div className="font-semibold text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 line-clamp-2 mt-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                        {p.nombre}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(p.precioVenta)}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          p.stock <= p.stockMinimo
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {p.stock} {p.unidad}s
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sección Servicios / Taller */}
          {filteredServices.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2 px-1 mt-4">
                <Smartphone className="w-4 h-4 text-blue-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Tarifas Rápidas de Taller ({filteredServices.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredServices.map(s => (
                  <div
                    key={s.id}
                    className="p-3.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-blue-600 dark:text-blue-400">{s.dispositivo}</span>
                        <span className="text-zinc-400">⏱ {s.duracionMin} min</span>
                      </div>
                      <div className="font-bold text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                        {s.nombre}
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <button
                        onClick={() =>
                          addToCart({
                            id: 'SRV-CMP-' + s.id + '-' + Date.now(),
                            sku: s.repuestoCompatibleSku || s.sku,
                            nombre: `${s.dispositivo} - ${s.nombre} (Compatible)`,
                            tipo: 'SERVICIO',
                            precioUnitario: s.precioCompatible,
                            cantidad: 1,
                          })
                        }
                        className="px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 border border-zinc-200 dark:border-zinc-700 hover:border-blue-400 rounded-xl text-left transition"
                      >
                        <div className="text-[9px] uppercase font-bold text-zinc-500">Compatible</div>
                        <div className="font-black text-xs text-zinc-900 dark:text-zinc-100">
                          {formatCurrency(s.precioCompatible)}
                        </div>
                      </button>

                      <button
                        onClick={() =>
                          addToCart({
                            id: 'SRV-ORG-' + s.id + '-' + Date.now(),
                            sku: s.repuestoOriginalSku || s.sku,
                            nombre: `${s.dispositivo} - ${s.nombre} (Original)`,
                            tipo: 'SERVICIO',
                            precioUnitario: s.precioOriginal,
                            cantidad: 1,
                          })
                        }
                        className="px-2.5 py-1.5 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 rounded-xl text-left transition"
                      >
                        <div className="text-[9px] uppercase font-bold text-blue-600 dark:text-blue-400">Original</div>
                        <div className="font-black text-xs text-blue-700 dark:text-blue-300">
                          {formatCurrency(s.precioOriginal)}
                        </div>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Columna Derecha: Ticket / Carrito de Venta y Cobro (5 cols) */}
      <div className="lg:col-span-5 flex flex-col bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden h-[calc(100vh-140px)]">
        {/* Cabecera Carrito */}
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-950">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-blue-600" />
            <h2 className="font-black text-base text-zinc-900 dark:text-zinc-100">Mostrador TPV</h2>
            <span className="text-xs bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded-full font-bold">
              {cart.reduce((s, i) => s + i.cantidad, 0)} items
            </span>
          </div>

          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs text-zinc-400 hover:text-red-500 font-semibold transition"
            >
              Vaciar
            </button>
          )}
        </div>

        {/* Banner Venta Cruzada (Upselling) Inteligente */}
        {hasRepairInCart && !hasHydrogelInCart && (
          <div className="m-3 p-3 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 rounded-2xl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  ¡Protector Hidrogel a 12,00 €!
                </div>
                <div className="text-[10px] text-amber-700 dark:text-amber-400">
                  20% dto. especial al reparar pantalla o terminal
                </div>
              </div>
            </div>
            <button
              onClick={addHydrogelUpsell}
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black shadow-xs transition active:scale-95 whitespace-nowrap"
            >
              + Añadir (12€)
            </button>
          </div>
        )}

        {/* Líneas del Carrito */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-400">
              <div className="w-16 h-16 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-3 text-zinc-300">
                <ShoppingCart className="w-8 h-8" />
              </div>
              <p className="font-semibold text-sm">El mostrador está listo</p>
              <p className="text-xs text-zinc-400 max-w-xs mt-1">
                Selecciona accesorios o servicios a la izquierda para añadir al ticket de venta.
              </p>
            </div>
          ) : (
            cart.map(item => (
              <div
                key={item.id}
                className="p-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200 dark:border-zinc-700/60 flex items-center justify-between gap-2"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                    {item.nombre}
                  </div>
                  <div className="text-[11px] text-zinc-500 flex items-center gap-2 mt-0.5">
                    <span>{formatCurrency(item.precioUnitario)}/ud</span>
                    {item.descuentoPorcentaje ? (
                      <span className="text-amber-600 font-bold bg-amber-100 dark:bg-amber-950/60 px-1.5 py-0.2 rounded text-[10px]">
                        -{item.descuentoPorcentaje}% DTO
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Controles cantidad */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700">
                    <button
                      onClick={() => updateCartQuantity(item.id, -1)}
                      className="w-7 h-7 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-l-xl font-bold"
                    >
                      -
                    </button>
                    <span className="w-7 text-center text-xs font-bold">{item.cantidad}</span>
                    <button
                      onClick={() => updateCartQuantity(item.id, 1)}
                      className="w-7 h-7 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-r-xl font-bold"
                    >
                      +
                    </button>
                  </div>

                  <div className="w-16 text-right font-black text-xs text-zinc-900 dark:text-zinc-100">
                    {formatCurrency(item.subtotal)}
                  </div>

                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="p-1 text-zinc-400 hover:text-red-500 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desglose Totales y Botón Cobro */}
        <div className="p-4 bg-zinc-50 dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="flex justify-between text-xs text-zinc-500">
            <span>Base Imponible (21% IVA):</span>
            <span className="font-mono">{formatCurrency(baseImponible)}</span>
          </div>
          <div className="flex justify-between text-xs text-zinc-500">
            <span>Cuota IVA (21%):</span>
            <span className="font-mono">{formatCurrency(cuotaIva)}</span>
          </div>
          <div className="flex justify-between text-lg font-black text-zinc-900 dark:text-zinc-100 pt-1 border-t border-zinc-200 dark:border-zinc-800">
            <span>Total a Pagar:</span>
            <span className="text-xl text-blue-600 dark:text-blue-400 font-mono">
              {formatCurrency(totalCart)}
            </span>
          </div>

          <button
            disabled={cart.length === 0}
            onClick={() => setIsCheckoutOpen(true)}
            className="w-full mt-2 py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 text-white font-black text-base rounded-2xl shadow-md transition flex items-center justify-center gap-2 active:scale-98 cursor-pointer disabled:cursor-not-allowed"
          >
            <Banknote className="w-5 h-5" />
            Cobrar Mostrador ({formatCurrency(totalCart)})
          </button>
        </div>
      </div>

      {/* Modal de Cobro TPV */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800">
            <div className="flex justify-between items-center pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="text-lg font-black text-zinc-900 dark:text-zinc-100">Cobrar Ticket</h3>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 text-lg"
              >
                ✕
              </button>
            </div>

            <div className="text-center py-4 bg-blue-50 dark:bg-blue-950/40 rounded-2xl my-4">
              <div className="text-xs uppercase font-bold text-blue-600 dark:text-blue-400">Total a Pagar</div>
              <div className="text-3xl font-black text-zinc-900 dark:text-zinc-100 font-mono mt-0.5">
                {formatCurrency(totalCart)}
              </div>
            </div>

            {/* Selector de Método de Pago */}
            <div className="grid grid-cols-3 gap-2.5 mb-4">
              <button
                type="button"
                onClick={() => setSelectedMethod('EFECTIVO')}
                className={`py-3 px-2 rounded-2xl border flex flex-col items-center gap-1 transition ${
                  selectedMethod === 'EFECTIVO'
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-black'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Banknote className="w-5 h-5" />
                <span className="text-xs">Efectivo</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMethod('TARJETA')}
                className={`py-3 px-2 rounded-2xl border flex flex-col items-center gap-1 transition ${
                  selectedMethod === 'TARJETA'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-black'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <CreditCard className="w-5 h-5" />
                <span className="text-xs">Tarjeta (TPV)</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMethod('BIZUM')}
                className={`py-3 px-2 rounded-2xl border flex flex-col items-center gap-1 transition ${
                  selectedMethod === 'BIZUM'
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 font-black'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Smartphone className="w-5 h-5" />
                <span className="text-xs">Bizum</span>
              </button>
            </div>

            {/* Detalle Efectivo con Botones Rápidos de Cambio */}
            {selectedMethod === 'EFECTIVO' && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl mb-4 border border-zinc-200 dark:border-zinc-700">
                <label className="text-xs font-bold text-zinc-600 dark:text-zinc-300 block mb-1">
                  Importe Entregado (€):
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder={totalCart.toFixed(2)}
                  value={cashGiven}
                  onChange={e => setCashGiven(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl font-mono text-lg font-bold"
                />

                <div className="flex gap-1.5 mt-2">
                  {quickCashButtons.map(amt => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCashGiven(amt.toString())}
                      className="flex-1 py-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 rounded-lg text-xs font-bold"
                    >
                      {amt}€
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCashGiven(totalCart.toFixed(2))}
                    className="flex-1 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-lg text-xs font-bold"
                  >
                    Exacto
                  </button>
                </div>

                <div className="mt-3 flex justify-between items-center text-sm font-bold pt-2 border-t border-zinc-200 dark:border-zinc-700">
                  <span>Cambio a Devolver:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-mono text-lg">
                    {formatCurrency(changeDue)}
                  </span>
                </div>
              </div>
            )}

            {/* Datos opcionales del cliente */}
            <div className="space-y-2 mb-4">
              <input
                type="text"
                placeholder="Nombre cliente (opcional para ticket)"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-xl text-xs"
              />
              <input
                type="text"
                placeholder="Teléfono (opcional)"
                value={customerPhone}
                onChange={e => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-xl text-xs"
              />
            </div>

            <button
              onClick={handleCheckout}
              disabled={isProcessing}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl shadow-md transition flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-5 h-5" />
              {isProcessing ? 'Firmando VeriFactu...' : 'Emitir Factura y Cobrar'}
            </button>
          </div>
        </div>
      )}

      {/* Modal de Impresión de Ticket Térmico tras cobro */}
      {lastIssuedInvoice && (
        <PrintModal
          type="TICKET_80MM"
          invoice={lastIssuedInvoice}
          onClose={() => setLastIssuedInvoice(null)}
        />
      )}
    </div>
  );
};
