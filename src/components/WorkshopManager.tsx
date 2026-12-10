import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { RepairOrder, RepairStatus, QualityType } from '../types';
import { formatCurrency, formatDateTime, checkWarrantyStatus } from '../utils/crypto';
import { PatternLock } from './workshop/PatternLock';
import { PrintModal } from './PrintModal';
import {
  Wrench,
  Plus,
  Search,
  MessageCircle,
  Tag,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Printer,
  ShoppingBag,
} from 'lucide-react';

export const WorkshopManager: React.FC = () => {
  const {
    repairOrders,
    services,
    addRepairOrder,
    updateRepairStatus,
    findRepairsByImei,
    addToCart,
  } = useApp();

  // Estados locales
  const [activeTab, setActiveTab] = useState<'KANBAN' | 'RECEPCION' | 'GARANTIAS'>('KANBAN');
  const [imeiSearch, setImeiSearch] = useState('');
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState<{
    order: RepairOrder;
    type: 'RESGUARDO_80MM' | 'ETIQUETA_30X50MM';
  } | null>(null);

  // Formulario de Recepción
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteTelefono, setClienteTelefono] = useState('');
  const [dispositivo, setDispositivo] = useState('');
  const [imei, setImei] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState(services[0]?.id || '');
  const [calidad, setCalidad] = useState<QualityType>('COMPATIBLE');
  const [precioAcordado, setPrecioAcordado] = useState<number>(services[0]?.precioCompatible || 0);
  const [senalPagada, setSenalPagada] = useState<number>(0);
  const [unlockType, setUnlockType] = useState<'PATRON' | 'PIN' | 'NINGUNO'>('PATRON');
  const [patron, setPatron] = useState<number[]>([]);
  const [pin, setPin] = useState('');
  const [notasTecnico, setNotasTecnico] = useState('');

  // Checklist
  const [encendido, setEncendido] = useState(true);
  const [tactilOk, setTactilOk] = useState(true);
  const [camaraOk, setCamaraOk] = useState(true);
  const [mojado, setMojado] = useState(false);
  const [sonidoOk, setSonidoOk] = useState(true);
  const [cargaOk, setCargaOk] = useState(true);
  const [notasVisuales, setNotasVisuales] = useState('');

  // Columnas Kanban
  const kanbanColumns: { id: RepairStatus; label: string; color: string }[] = [
    { id: 'DIAGNOSTICO_PENDIENTE', label: 'Pendiente Diagnóstico', color: 'border-amber-400 bg-amber-500/10' },
    { id: 'ESPERANDO_PIEZA', label: 'Esperando Pieza', color: 'border-orange-500 bg-orange-500/10' },
    { id: 'EN_REPARACION', label: 'En Reparación', color: 'border-blue-500 bg-blue-500/10' },
    { id: 'LISTO_RECOGER', label: 'Listo para Recoger', color: 'border-emerald-500 bg-emerald-500/10' },
    { id: 'ENTREGADO', label: 'Entregado / Cerrado', color: 'border-zinc-400 bg-zinc-500/10' },
  ];

  // Actualizar precio automático al seleccionar servicio o calidad
  const handleServiceChange = (srvId: string, q: QualityType) => {
    setSelectedServiceId(srvId);
    setCalidad(q);
    const srv = services.find(s => s.id === srvId);
    if (srv) {
      setPrecioAcordado(q === 'ORIGINAL' ? srv.precioOriginal : srv.precioCompatible);
    }
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteNombre || !clienteTelefono || !dispositivo || !imei) {
      alert('Por favor, rellena todos los campos obligatorios (Cliente, Teléfono, Dispositivo e IMEI).');
      return;
    }

    const srv = services.find(s => s.id === selectedServiceId);
    const srvNombre = srv ? `${srv.nombre} (${calidad === 'ORIGINAL' ? 'Original' : 'Compatible'})` : 'Reparación';
    const repuestoSku = srv
      ? calidad === 'ORIGINAL'
        ? srv.repuestoOriginalSku
        : srv.repuestoCompatibleSku
      : undefined;

    const isBattery = srv?.tipo === 'BATERIA';
    const garantiaMeses: 3 | 12 = isBattery ? 12 : 3;

    const newOrder = addRepairOrder({
      clienteNombre,
      clienteTelefono,
      dispositivo,
      imei: imei.trim(),
      servicioId: selectedServiceId,
      servicioNombre: srvNombre,
      calidad,
      precioAcordado: Number(precioAcordado),
      senalPagada: Number(senalPagada),
      estado: 'DIAGNOSTICO_PENDIENTE',
      patronDesbloqueo: unlockType === 'PATRON' ? patron : undefined,
      pinDesbloqueo: unlockType === 'PIN' ? pin : undefined,
      checklist: {
        encendido,
        tactilOk,
        camaraOk,
        mojado,
        sonidoOk,
        cargaOk,
        notasVisuales,
      },
      repuestoSkuAsociado: repuestoSku,
      fechaEntrada: new Date().toISOString(),
      garantiaMeses,
      notasTecnico,
    });

    // Abrir automáticamente el modal de resguardo para imprimir
    setSelectedOrderForPrint({ order: newOrder, type: 'RESGUARDO_80MM' });

    // Limpiar formulario y volver al tablero
    setActiveTab('KANBAN');
    setClienteNombre('');
    setClienteTelefono('');
    setDispositivo('');
    setImei('');
    setSenalPagada(0);
    setPatron([]);
    setPin('');
    setNotasVisuales('');
    setNotasTecnico('');
  };

  const generateWhatsAppUrl = (order: RepairOrder) => {
    const phoneClean = order.clienteTelefono.replace(/\D/g, '');
    const telWithCountry = phoneClean.startsWith('34') ? phoneClean : `34${phoneClean}`;
    const msg = encodeURIComponent(
      `¡Hola ${order.clienteNombre}! 👋 Te informamos desde Alltek Bilbao de que tu ${order.dispositivo} ya está reparado y listo para recoger en nuestra tienda de Alameda de Recalde, 47 (Abando, Bilbao).\n\n` +
      `📌 Importe pendiente: ${formatCurrency(order.importePendiente)}.\n` +
      `🕒 Horario: L-V 10:00–14:15 y 16:30–20:15 | Sábados 11:00–14:15.\n` +
      `¡Te esperamos!`
    );
    return `https://wa.me/${telWithCountry}?text=${msg}`;
  };

  // Resultados de búsqueda por IMEI
  const searchResults = imeiSearch ? findRepairsByImei(imeiSearch) : [];

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Navegación de Pestañas de Taller */}
      <div className="bg-white dark:bg-zinc-900 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('KANBAN')}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
              activeTab === 'KANBAN'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
            }`}
          >
            <Wrench className="w-4 h-4" />
            Tablero de Órdenes ({repairOrders.filter(o => o.estado !== 'ENTREGADO').length} Activas)
          </button>

          <button
            onClick={() => setActiveTab('RECEPCION')}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
              activeTab === 'RECEPCION'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
            }`}
          >
            <Plus className="w-4 h-4" />
            Nueva Recepción Express
          </button>

          <button
            onClick={() => setActiveTab('GARANTIAS')}
            className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
              activeTab === 'GARANTIAS'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Consulta de Garantías IMEI
          </button>
        </div>

        {/* Buscador Rápido de IMEI integrado */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Buscar por IMEI..."
            value={imeiSearch}
            onChange={e => {
              setImeiSearch(e.target.value);
              if (e.target.value) setActiveTab('GARANTIAS');
            }}
            className="w-full pl-9 pr-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-xl text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* VISTA 1: TABLERO KANBAN */}
      {activeTab === 'KANBAN' && (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 flex-1 overflow-x-auto pb-4">
          {kanbanColumns.map(col => {
            const ordersInCol = repairOrders.filter(o => o.estado === col.id);

            return (
              <div
                key={col.id}
                className="bg-zinc-100/70 dark:bg-zinc-900/40 rounded-3xl p-3 border border-zinc-200 dark:border-zinc-800 flex flex-col min-w-[280px]"
              >
                {/* Encabezado de Columna */}
                <div className={`p-2.5 rounded-2xl border-l-4 mb-3 flex items-center justify-between ${col.color}`}>
                  <span className="font-bold text-xs uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                    {col.label}
                  </span>
                  <span className="text-xs bg-white dark:bg-zinc-800 px-2 py-0.5 rounded-full font-black text-zinc-700 dark:text-zinc-300 shadow-2xs">
                    {ordersInCol.length}
                  </span>
                </div>

                {/* Tarjetas de Órdenes */}
                <div className="flex-1 space-y-3 overflow-y-auto max-h-[calc(100vh-250px)] pr-1">
                  {ordersInCol.length === 0 ? (
                    <div className="h-28 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-2xl flex items-center justify-center text-[11px] text-zinc-400 italic">
                      Sin órdenes aquí
                    </div>
                  ) : (
                    ordersInCol.map(order => (
                      <div
                        key={order.id}
                        className="bg-white dark:bg-zinc-900 p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-3 group"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-black text-blue-600 dark:text-blue-400">
                              {order.id}
                            </span>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase ${
                                order.calidad === 'ORIGINAL'
                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                  : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                              }`}
                            >
                              {order.calidad}
                            </span>
                          </div>

                          <div className="font-black text-sm text-zinc-900 dark:text-zinc-100 mt-1">
                            {order.dispositivo}
                          </div>
                          <div className="text-xs text-zinc-600 dark:text-zinc-400 font-medium">
                            {order.servicioNombre}
                          </div>
                          <div className="text-[10px] text-zinc-400 font-mono mt-0.5">
                            IMEI: ...{order.imei.slice(-6)}
                          </div>
                        </div>

                        {/* Detalles de desbloqueo y cliente */}
                        <div className="bg-zinc-50 dark:bg-zinc-800/50 p-2 rounded-xl text-xs space-y-1">
                          <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                            <span>Cliente:</span>
                            <span className="font-semibold truncate max-w-[120px]">{order.clienteNombre}</span>
                          </div>

                          {order.pinDesbloqueo && (
                            <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                              <span>PIN:</span>
                              <span className="font-mono font-bold text-blue-600">{order.pinDesbloqueo}</span>
                            </div>
                          )}

                          {order.patronDesbloqueo && order.patronDesbloqueo.length > 0 && (
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-zinc-500">Patrón:</span>
                              <div className="scale-60 origin-right">
                                <PatternLock value={order.patronDesbloqueo} readOnly size={45} />
                              </div>
                            </div>
                          )}

                          <div className="flex justify-between items-center pt-1 border-t border-zinc-200 dark:border-zinc-700 text-xs">
                            <span>Pendiente:</span>
                            <span className="font-black text-zinc-900 dark:text-zinc-100">
                              {formatCurrency(order.importePendiente)}
                            </span>
                          </div>
                        </div>

                        {/* Acciones Rápidas */}
                        <div className="flex items-center justify-between gap-1 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                          {/* Botón WhatsApp si está listo */}
                          {order.estado === 'LISTO_RECOGER' ? (
                            <a
                              href={generateWhatsAppUrl(order)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold flex items-center gap-1 shadow-xs transition"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          ) : (
                            <div className="flex gap-1">
                              <button
                                onClick={() =>
                                  setSelectedOrderForPrint({ order, type: 'RESGUARDO_80MM' })
                                }
                                title="Imprimir Resguardo 80mm"
                                className="p-1.5 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 rounded-lg transition"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() =>
                                  setSelectedOrderForPrint({ order, type: 'ETIQUETA_30X50MM' })
                                }
                                title="Imprimir Etiqueta Bandeja 30x50mm"
                                className="p-1.5 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 rounded-lg transition"
                              >
                                <Tag className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          {/* Pasar a cobrar al TPV cuando está listo para recoger */}
                          {order.estado === 'LISTO_RECOGER' && (
                            <button
                              onClick={() => {
                                addToCart({
                                  id: 'COBRO-ORD-' + order.id,
                                  sku: order.id,
                                  nombre: `Cobro Reparación ${order.id} - ${order.dispositivo}`,
                                  tipo: 'REPARACION_COBRO',
                                  precioUnitario: order.importePendiente,
                                  cantidad: 1,
                                  repairOrderId: order.id,
                                });
                                alert(`Cobro de ${formatCurrency(order.importePendiente)} añadido al mostrador TPV.`);
                              }}
                              className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[11px] font-black flex items-center gap-1"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              Cobrar
                            </button>
                          )}

                          {/* Selector de cambio de estado */}
                          <select
                            value={order.estado}
                            onChange={e => updateRepairStatus(order.id, e.target.value as RepairStatus)}
                            className="text-[10px] bg-zinc-100 dark:bg-zinc-800 border-none rounded-lg px-2 py-1 font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
                          >
                            <option value="DIAGNOSTICO_PENDIENTE">Diagnóstico</option>
                            <option value="ESPERANDO_PIEZA">Esperando Pieza</option>
                            <option value="EN_REPARACION">En Reparación</option>
                            <option value="LISTO_RECOGER">Listo Recoger</option>
                            <option value="ENTREGADO">Entregado</option>
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VISTA 2: RECEPCIÓN EXPRESS */}
      {activeTab === 'RECEPCION' && (
        <form
          onSubmit={handleCreateOrder}
          className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm max-w-4xl mx-auto w-full space-y-6"
        >
          <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div>
              <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-100">Recepción Express de Taller</h2>
              <p className="text-xs text-zinc-500">
                Registra la entrada del terminal, captura el patrón táctil y emite el resguardo de 80mm con garantía legal.
              </p>
            </div>
            <span className="text-xs font-mono font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-full">
              Garantía: 12 meses baterías / 3 meses componentes
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Columna Izquierda: Datos Cliente y Dispositivo */}
            <div className="space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                1. Datos del Cliente & Terminal
              </h3>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Aitor Goikoetxea"
                  value={clienteNombre}
                  onChange={e => setClienteNombre(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Teléfono Móvil (WhatsApp) *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Ej: 644112233"
                  value={clienteTelefono}
                  onChange={e => setClienteTelefono(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Dispositivo / Modelo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: iPhone 13"
                    value={dispositivo}
                    onChange={e => setDispositivo(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    IMEI (15 dígitos) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={15}
                    placeholder="354890123456789"
                    value={imei}
                    onChange={e => setImei(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-mono"
                  />
                </div>
              </div>

              {/* Servicio y Selección de Calidad */}
              <div>
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Servicio a Realizar
                </label>
                <select
                  value={selectedServiceId}
                  onChange={e => handleServiceChange(e.target.value, calidad)}
                  className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm"
                >
                  {services.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.dispositivo} - {s.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {/* Conmutador Calidad Original vs Compatible */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleServiceChange(selectedServiceId, 'COMPATIBLE')}
                  className={`p-3 rounded-2xl border text-left transition ${
                    calidad === 'COMPATIBLE'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                      : 'border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  <div className="text-[10px] uppercase font-black">Calidad Compatible</div>
                  <div className="text-base font-black mt-0.5">
                    {formatCurrency(
                      services.find(s => s.id === selectedServiceId)?.precioCompatible || 0
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleServiceChange(selectedServiceId, 'ORIGINAL')}
                  className={`p-3 rounded-2xl border text-left transition ${
                    calidad === 'ORIGINAL'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                      : 'border-zinc-200 dark:border-zinc-700'
                  }`}
                >
                  <div className="text-[10px] uppercase font-black">Calidad Original</div>
                  <div className="text-base font-black mt-0.5">
                    {formatCurrency(
                      services.find(s => s.id === selectedServiceId)?.precioOriginal || 0
                    )}
                  </div>
                </button>
              </div>

              {/* Precios y Señal */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Presupuesto Acordado (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={precioAcordado}
                    onChange={e => setPrecioAcordado(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                    Señal / Entrega a cuenta (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={senalPagada}
                    onChange={e => setSenalPagada(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-bold text-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* Columna Derecha: Patrón de Desbloqueo y Checklist de Entrada */}
            <div className="space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                2. Seguridad & Checklist de Entrada
              </h3>

              {/* Selector Patrón vs PIN */}
              <div className="flex gap-2 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setUnlockType('PATRON')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${
                    unlockType === 'PATRON' ? 'bg-white dark:bg-zinc-900 shadow-xs' : 'text-zinc-500'
                  }`}
                >
                  Patrón 9 Puntos
                </button>
                <button
                  type="button"
                  onClick={() => setUnlockType('PIN')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${
                    unlockType === 'PIN' ? 'bg-white dark:bg-zinc-900 shadow-xs' : 'text-zinc-500'
                  }`}
                >
                  PIN Numérico
                </button>
                <button
                  type="button"
                  onClick={() => setUnlockType('NINGUNO')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${
                    unlockType === 'NINGUNO' ? 'bg-white dark:bg-zinc-900 shadow-xs' : 'text-zinc-500'
                  }`}
                >
                  Sin Bloqueo
                </button>
              </div>

              {unlockType === 'PATRON' && (
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200 dark:border-zinc-700/60 flex flex-col items-center">
                  <PatternLock value={patron} onChange={setPatron} size={200} />
                </div>
              )}

              {unlockType === 'PIN' && (
                <div>
                  <input
                    type="text"
                    placeholder="PIN de 4 a 6 dígitos (ej: 1234)"
                    value={pin}
                    onChange={e => setPin(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-mono text-center text-lg tracking-widest"
                  />
                </div>
              )}

              {/* Checklist Switches */}
              <div className="bg-zinc-50 dark:bg-zinc-800/40 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-700 space-y-2">
                <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">
                  Estado Inicial del Dispositivo:
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { label: '¿Enciende?', val: encendido, setVal: setEncendido },
                    { label: '¿Táctil responde?', val: tactilOk, setVal: setTactilOk },
                    { label: '¿Cámaras OK?', val: camaraOk, setVal: setCamaraOk },
                    { label: '¿Altavoz/Micro OK?', val: sonidoOk, setVal: setSonidoOk },
                    { label: '¿Carga correctamente?', val: cargaOk, setVal: setCargaOk },
                    { label: '¿Indicios de Humedad?', val: mojado, setVal: setMojado },
                  ].map((chk, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2 p-2 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={chk.val}
                        onChange={e => chk.setVal(e.target.checked)}
                        className="w-4 h-4 rounded-sm text-blue-600"
                      />
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">{chk.label}</span>
                    </label>
                  ))}
                </div>

                <div className="mt-2">
                  <input
                    type="text"
                    placeholder="Observaciones estéticas (arañazos, golpes en esquina...)"
                    value={notasVisuales}
                    onChange={e => setNotasVisuales(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <textarea
                  rows={2}
                  placeholder="Notas internas para el técnico..."
                  value={notasTecnico}
                  onChange={e => setNotasTecnico(e.target.value)}
                  className="w-full px-3.5 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('KANBAN')}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-zinc-600 hover:bg-zinc-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-black shadow-md flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              Guardar e Imprimir Resguardo 80mm
            </button>
          </div>
        </form>
      )}

      {/* VISTA 3: BUSCADOR DE GARANTÍAS POR IMEI */}
      {activeTab === 'GARANTIAS' && (
        <div className="space-y-4 max-w-4xl mx-auto w-full">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
            <h2 className="text-lg font-black text-zinc-900 dark:text-zinc-100 mb-1">
              Verificador de Garantía Legal por IMEI
            </h2>
            <p className="text-xs text-zinc-500 mb-4">
              Localiza el historial de intervenciones y comprueba la validez legal (12 meses en baterías / 3 meses en componentes).
            </p>

            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
              <input
                type="text"
                placeholder="Introduce el número IMEI completo o parcial..."
                value={imeiSearch}
                onChange={e => setImeiSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-zinc-50 dark:bg-zinc-800 rounded-2xl text-base font-mono border border-zinc-200 dark:border-zinc-700"
              />
            </div>
          </div>

          {imeiSearch && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-zinc-500 px-2">
                Resultados encontrados: {searchResults.length}
              </div>

              {searchResults.length === 0 ? (
                <div className="bg-white dark:bg-zinc-900 p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 text-center text-zinc-400">
                  <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-zinc-400" />
                  <p className="font-semibold text-sm">No consta ninguna orden con este IMEI</p>
                </div>
              ) : (
                searchResults.map(order => {
                  const warranty = checkWarrantyStatus(
                    order.fechaEntrega || order.fechaEntrada,
                    order.garantiaMeses
                  );

                  return (
                    <div
                      key={order.id}
                      className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-blue-600 text-sm">{order.id}</span>
                          <span className="text-xs bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md font-mono">
                            IMEI: {order.imei}
                          </span>
                        </div>
                        <h4 className="font-black text-base text-zinc-900 dark:text-zinc-100">
                          {order.dispositivo} — {order.servicioNombre}
                        </h4>
                        <div className="text-xs text-zinc-500">
                          Cliente: <strong>{order.clienteNombre}</strong> ({order.clienteTelefono}) | Entrada:{' '}
                          {formatDateTime(order.fechaEntrada)}
                        </div>
                      </div>

                      {/* Badge de Garantía */}
                      <div className="flex items-center gap-4">
                        <div
                          className={`p-3 rounded-2xl border flex items-center gap-3 ${
                            warranty.enGarantia
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-300'
                              : 'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-800 dark:text-red-300'
                          }`}
                        >
                          {warranty.enGarantia ? (
                            <ShieldCheck className="w-6 h-6 text-emerald-600" />
                          ) : (
                            <Clock className="w-6 h-6 text-red-500" />
                          )}
                          <div>
                            <div className="text-xs font-black uppercase">
                              {warranty.enGarantia ? 'EN GARANTÍA' : 'GARANTÍA VENCIDA'}
                            </div>
                            <div className="text-[11px]">
                              {warranty.enGarantia
                                ? `Vence en ${warranty.diasRestantes} días`
                                : `Plazo agotado (${order.garantiaMeses} meses)`}
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => setSelectedOrderForPrint({ order, type: 'RESGUARDO_80MM' })}
                          className="p-2.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded-xl text-zinc-700 dark:text-zinc-300"
                          title="Reimprimir resguardo"
                        >
                          <Printer className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal de Impresión Térmica */}
      {selectedOrderForPrint && (
        <PrintModal
          type={selectedOrderForPrint.type}
          repairOrder={selectedOrderForPrint.order}
          onClose={() => setSelectedOrderForPrint(null)}
        />
      )}
    </div>
  );
};
