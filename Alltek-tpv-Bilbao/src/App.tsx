import React, { useState } from 'react';
import { useApp } from './context/AppContext';
import { PosCounter } from './components/PosCounter';
import { WorkshopManager } from './components/WorkshopManager';
import { InventoryManager } from './components/InventoryManager';
import { CashClosing } from './components/CashClosing';
import { VeriFactuAudit } from './components/VeriFactuAudit';
import { BUSINESS_CONFIG } from './data/initialData';
import {
  Store,
  Wrench,
  Boxes,
  Coins,
  ShieldCheck,
  Sun,
  Moon,
  RotateCcw,
  MapPin,
  Phone,
  Clock,
} from 'lucide-react';

export const App: React.FC = () => {
  const { darkMode, setDarkMode, resetToInitialData, shift } = useApp();
  const [activeTab, setActiveTab] = useState<'POS' | 'TALLER' | 'ALMACEN' | 'CAJA' | 'VERIFACTU'>('POS');

  const navItems = [
    { id: 'POS', label: 'Mostrador TPV', icon: Store },
    { id: 'TALLER', label: 'Taller & Órdenes', icon: Wrench },
    { id: 'ALMACEN', label: 'Doble Almacén', icon: Boxes },
    { id: 'CAJA', label: 'Arqueo de Caja', icon: Coins },
    { id: 'VERIFACTU', label: 'VeriFactu SHA-256', icon: ShieldCheck },
  ] as const;

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col font-sans transition-colors duration-200">
      {/* Barra de Notificación / Cabecera Comercial Superior (no imprimible) */}
      <header className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 shadow-2xs no-print sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Logo y Datos Fiscales Reales */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-xl shadow-md tracking-tighter">
              AT
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-base tracking-tight text-zinc-900 dark:text-zinc-50">
                  {BUSINESS_CONFIG.nombreComercio}
                </h1>
                <span className="text-[10px] font-black uppercase bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full">
                  Bilbao Abando
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 text-[11px] text-zinc-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-zinc-400" /> {BUSINESS_CONFIG.direccion}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3 text-zinc-400" /> {BUSINESS_CONFIG.telefono}
                </span>
                <span className="hidden sm:flex items-center gap-1">
                  <Clock className="w-3 h-3 text-zinc-400" /> {BUSINESS_CONFIG.horarioSemana}
                </span>
              </div>
            </div>
          </div>

          {/* Menú de Navegación Principal */}
          <nav className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-800/80 rounded-2xl">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Controles del Sistema: Tema Oscuro, Reset de Datos */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-300 rounded-xl transition"
              title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => {
                if (confirm('¿Deseas restaurar todos los datos precargados iniciales de Alltek Bilbao?')) {
                  resetToInitialData();
                }
              }}
              className="p-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 text-zinc-500 rounded-xl transition"
              title="Restaurar datos de fábrica precargados"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Contenedor Principal de la Aplicación */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 no-print">
        {activeTab === 'POS' && <PosCounter />}
        {activeTab === 'TALLER' && <WorkshopManager />}
        {activeTab === 'ALMACEN' && <InventoryManager />}
        {activeTab === 'CAJA' && <CashClosing />}
        {activeTab === 'VERIFACTU' && <VeriFactuAudit />}
      </main>

      {/* Pie de Página (no imprimible) */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-2.5 px-4 text-center text-xs text-zinc-500 no-print flex flex-col sm:flex-row items-center justify-between max-w-7xl mx-auto w-full">
        <div>
          <strong>Alltek Bilbao TPV & Taller v2.4</strong> — CIF: {BUSINESS_CONFIG.cif} | Alameda de Recalde 47, Bilbao
        </div>
        <div className="text-[11px] text-zinc-400 mt-1 sm:mt-0 flex items-center gap-2">
          <span>Garantías: 12 meses baterías · 3 meses reparaciones</span>
          <span>•</span>
          <span className="text-emerald-600 font-bold">VeriFactu SHA-256 Activo</span>
        </div>
      </footer>
    </div>
  );
};
