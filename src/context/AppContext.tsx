import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  ProductStockItem,
  WorkshopService,
  RepairOrder,
  VeriFactuInvoice,
  CartItem,
  CashRegisterShift,
  PaymentMethod,
  RepairStatus,
} from '../types';
import {
  BUSINESS_CONFIG,
  INITIAL_PRODUCTS,
  INITIAL_SERVICES,
  INITIAL_REPAIR_ORDERS,
  INITIAL_INVOICES,
  GENESIS_HASH,
} from '../data/initialData';
import { calculateSha256, buildVeriFactuCanonicalString } from '../utils/crypto';

interface AppContextType {
  products: ProductStockItem[];
  services: WorkshopService[];
  repairOrders: RepairOrder[];
  invoices: VeriFactuInvoice[];
  cart: CartItem[];
  shift: CashRegisterShift;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;

  // Carrito
  addToCart: (item: Omit<CartItem, 'subtotal'>) => void;
  removeFromCart: (id: string) => void;
  updateCartQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
  addHydrogelUpsell: () => void;

  // Taller
  addRepairOrder: (order: Omit<RepairOrder, 'id' | 'repuestoDescontado' | 'importePendiente'>) => RepairOrder;
  updateRepairStatus: (orderId: string, newStatus: RepairStatus) => void;
  updateRepairOrder: (order: RepairOrder) => void;
  findRepairsByImei: (imei: string) => RepairOrder[];

  // Facturación VeriFactu
  processCheckout: (params: {
    metodoPago: PaymentMethod;
    importeEntregado?: number;
    cliente?: { nombre: string; telefono?: string; nif?: string };
    repairOrderIdToClose?: string;
  }) => Promise<VeriFactuInvoice>;
  createRectificativeInvoice: (facturaOriginalId: string, motivo: string) => Promise<VeriFactuInvoice>;
  verifyChainIntegrity: () => Promise<{ valid: boolean; errorIndex?: number; message: string }>;

  // Stock
  updateStock: (sku: string, delta: number) => void;
  updateProduct: (product: ProductStockItem) => void;

  // Caja
  closeShiftWithBlindCount: (desglose: Record<number, number>) => CashRegisterShift;
  openNewShift: (fondoInicial: number) => void;

  // Reset
  resetToInitialData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  PRODUCTS: 'alltek_products_v1',
  SERVICES: 'alltek_services_v1',
  REPAIRS: 'alltek_repairs_v1',
  INVOICES: 'alltek_invoices_v1',
  SHIFT: 'alltek_shift_v1',
  DARK_MODE: 'alltek_dark_mode_v1',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<ProductStockItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [services] = useState<WorkshopService[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SERVICES);
    return saved ? JSON.parse(saved) : INITIAL_SERVICES;
  });

  const [repairOrders, setRepairOrders] = useState<RepairOrder[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.REPAIRS);
    return saved ? JSON.parse(saved) : INITIAL_REPAIR_ORDERS;
  });

  const [invoices, setInvoices] = useState<VeriFactuInvoice[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.INVOICES);
    return saved ? JSON.parse(saved) : INITIAL_INVOICES;
  });

  const [shift, setShift] = useState<CashRegisterShift>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SHIFT);
    if (saved) return JSON.parse(saved);
    return {
      id: 'TURNO-' + new Date().toISOString().slice(0, 10),
      fechaApertura: new Date().toISOString(),
      fondoCajaInicial: 150.00,
      totalVentasTienda: { efectivo: 0, tarjeta: 34.90, bizum: 0 },
      totalReparaciones: { efectivo: 0, tarjeta: 0, bizum: 0 },
      totalSenales: { efectivo: 50.00, tarjeta: 0, bizum: 0 },
      totalGastosRetiros: 0,
      cerrado: false,
    };
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.DARK_MODE);
    return saved ? JSON.parse(saved) : false;
  });

  const [cart, setCart] = useState<CartItem[]>([]);

  // Sincronizaciones con localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REPAIRS, JSON.stringify(repairOrders));
  }, [repairOrders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
  }, [invoices]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SHIFT, JSON.stringify(shift));
  }, [shift]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DARK_MODE, JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Sincronización en tiempo real con Cloud Firestore
  useEffect(() => {
    const seedIfEmpty = async () => {
      try {
        const prodSnap = await getDocs(collection(db, 'products'));
        if (prodSnap.empty) {
          const batch = writeBatch(db);
          INITIAL_PRODUCTS.forEach(p => batch.set(doc(db, 'products', p.id), p));
          INITIAL_REPAIR_ORDERS.forEach(r => batch.set(doc(db, 'repairOrders', r.id), r));
          INITIAL_INVOICES.forEach(inv => batch.set(doc(db, 'invoices', inv.id), inv));
          await batch.commit();
        }
      } catch (err) {
        console.warn('Firestore seed/sync omitido (revisa reglas o conexión):', err);
      }
    };
    seedIfEmpty();

    const unsubProducts = onSnapshot(collection(db, 'products'), snap => {
      if (!snap.empty) {
        setProducts(snap.docs.map(d => d.data() as ProductStockItem));
      }
    });

    const unsubRepairs = onSnapshot(collection(db, 'repairOrders'), snap => {
      if (!snap.empty) {
        const list = snap.docs.map(d => d.data() as RepairOrder);
        list.sort((a, b) => b.fechaEntrada.localeCompare(a.fechaEntrada));
        setRepairOrders(list);
      }
    });

    const unsubInvoices = onSnapshot(collection(db, 'invoices'), snap => {
      if (!snap.empty) {
        const list = snap.docs.map(d => d.data() as VeriFactuInvoice);
        list.sort((a, b) => a.fechaHora.localeCompare(b.fechaHora));
        setInvoices(list);
      }
    });

    const unsubShift = onSnapshot(doc(db, 'shifts', 'current'), snap => {
      if (snap.exists()) {
        setShift(snap.data() as CashRegisterShift);
      }
    });

    return () => {
      unsubProducts();
      unsubRepairs();
      unsubInvoices();
      unsubShift();
    };
  }, []);

  // Carrito
  const addToCart = (item: Omit<CartItem, 'subtotal'>) => {
    setCart(prev => {
      const existing = prev.find(i => i.sku === item.sku && i.tipo === item.tipo);
      const discount = item.descuentoPorcentaje || 0;
      if (existing) {
        return prev.map(i => {
          if (i === existing) {
            const newQty = i.cantidad + item.cantidad;
            const unitPrice = i.precioUnitario * (1 - (i.descuentoPorcentaje || 0) / 100);
            return {
              ...i,
              cantidad: newQty,
              subtotal: unitPrice * newQty,
            };
          }
          return i;
        });
      }
      const unitPrice = item.precioUnitario * (1 - discount / 100);
      return [...prev, { ...item, subtotal: unitPrice * item.cantidad }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const updateCartQuantity = (id: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.id === id) {
            const newQty = item.cantidad + delta;
            if (newQty <= 0) return null;
            const unitPrice = item.precioUnitario * (1 - (item.descuentoPorcentaje || 0) / 100);
            return {
              ...item,
              cantidad: newQty,
              subtotal: unitPrice * newQty,
            };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const clearCart = () => setCart([]);

  const addHydrogelUpsell = () => {
    const hydrogelProd = products.find(p => p.sku === 'ACC-HIDRO-01');
    if (!hydrogelProd) return;
    addToCart({
      id: 'UPSELL-' + Date.now(),
      sku: hydrogelProd.sku,
      nombre: 'Protector Hidrogel a medida (20% DTO Taller)',
      tipo: 'PRODUCTO',
      precioUnitario: 15.00,
      cantidad: 1,
      descuentoPorcentaje: 20, // 12,00 €
    });
  };

  // Stock
  const updateStock = (sku: string, delta: number) => {
    setProducts(prev =>
      prev.map(p => {
        if (p.sku === sku) {
          const newStock = Math.max(0, p.stock + delta);
          const updated = { ...p, stock: newStock };
          setDoc(doc(db, 'products', p.id), updated).catch(console.error);
          return updated;
        }
        return p;
      })
    );
  };

  const updateProduct = (product: ProductStockItem) => {
    setProducts(prev => prev.map(p => (p.id === product.id ? product : p)));
    setDoc(doc(db, 'products', product.id), product).catch(console.error);
  };

  // Taller
  const addRepairOrder = (orderData: Omit<RepairOrder, 'id' | 'repuestoDescontado' | 'importePendiente'>) => {
    const nextNum = repairOrders.length + 42;
    const newId = `ORD-2026-${String(nextNum).padStart(4, '0')}`;
    const pendiente = Math.max(0, orderData.precioAcordado - orderData.senalPagada);
    const newOrder: RepairOrder = {
      ...orderData,
      id: newId,
      importePendiente: pendiente,
      repuestoDescontado: false,
    };

    // Si hubo señal entregada, registrar en turno de caja
    if (orderData.senalPagada > 0) {
      setShift(s => ({
        ...s,
        totalSenales: {
          ...s.totalSenales,
          efectivo: s.totalSenales.efectivo + orderData.senalPagada,
        },
      }));
    }

    setRepairOrders(prev => [newOrder, ...prev]);
    setDoc(doc(db, 'repairOrders', newOrder.id), newOrder).catch(console.error);
    return newOrder;
  };

  const updateRepairStatus = (orderId: string, newStatus: RepairStatus) => {
    setRepairOrders(prev =>
      prev.map(order => {
        if (order.id !== orderId) return order;

        let shouldDeduct = false;
        let fechaListo = order.fechaListo;
        let fechaEntrega = order.fechaEntrega;

        if (newStatus === 'LISTO_RECOGER') {
          fechaListo = new Date().toISOString();
          if (!order.repuestoDescontado && order.repuestoSkuAsociado) {
            shouldDeduct = true;
          }
        } else if (newStatus === 'ENTREGADO') {
          fechaEntrega = new Date().toISOString();
        }

        if (shouldDeduct && order.repuestoSkuAsociado) {
          updateStock(order.repuestoSkuAsociado, -1);
        }

        const updatedOrder = {
          ...order,
          estado: newStatus,
          fechaListo,
          fechaEntrega,
          repuestoDescontado: order.repuestoDescontado || shouldDeduct,
        };
        setDoc(doc(db, 'repairOrders', order.id), updatedOrder).catch(console.error);
        return updatedOrder;
      })
    );
  };

  const updateRepairOrder = (order: RepairOrder) => {
    setRepairOrders(prev => prev.map(o => (o.id === order.id ? order : o)));
    setDoc(doc(db, 'repairOrders', order.id), order).catch(console.error);
  };

  const findRepairsByImei = (imei: string) => {
    const clean = imei.trim().toLowerCase();
    if (!clean) return [];
    return repairOrders.filter(o => o.imei.toLowerCase().includes(clean));
  };

  // VeriFactu Checkout
  const processCheckout = async (params: {
    metodoPago: PaymentMethod;
    importeEntregado?: number;
    cliente?: { nombre: string; telefono?: string; nif?: string };
    repairOrderIdToClose?: string;
  }): Promise<VeriFactuInvoice> => {
    if (cart.length === 0) {
      throw new Error('El carrito está vacío');
    }

    const total = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const baseImponible = Number((total / 1.21).toFixed(2));
    const cuotaIva = Number((total - baseImponible).toFixed(2));

    const nextInvoiceIndex = invoices.length + 2;
    const numeroFactura = `F-2026-${String(nextInvoiceIndex).padStart(4, '0')}`;
    const fechaHora = new Date().toISOString();

    const lastInvoice = invoices[invoices.length - 1];
    const hashAnterior = lastInvoice ? lastInvoice.hashActual : GENESIS_HASH;

    const canonicalString = buildVeriFactuCanonicalString({
      cif: BUSINESS_CONFIG.cif,
      numeroFactura,
      fechaHora,
      total,
      hashAnterior,
    });

    const hashActual = await calculateSha256(canonicalString);
    const qrPayload = `https://verifactu.bizkaia.eus/consulta?cif=${BUSINESS_CONFIG.cif}&num=${numeroFactura}&tot=${total.toFixed(2)}&hash=${hashActual.slice(0, 8)}`;

    const newInvoice: VeriFactuInvoice = {
      id: 'INV-' + Date.now(),
      numeroFactura,
      tipo: 'SIMPLIFICADA',
      fechaHora,
      cliente: params.cliente,
      lineas: cart.map(i => ({
        sku: i.sku,
        descripcion: i.nombre,
        cantidad: i.cantidad,
        precioUnitario: i.precioUnitario * (1 - (i.descuentoPorcentaje || 0) / 100),
        subtotal: i.subtotal,
      })),
      baseImponible,
      tipoIva: 21,
      cuotaIva,
      total,
      metodoPago: params.metodoPago,
      importeEntregado: params.importeEntregado,
      cambioDevuelto: params.importeEntregado ? Math.max(0, params.importeEntregado - total) : 0,
      hashAnterior,
      hashActual,
      payloadFirmado: canonicalString,
      qrPayload,
    };

    // Descontar inventario de productos vendidos directamente
    cart.forEach(item => {
      if (item.tipo === 'PRODUCTO') {
        updateStock(item.sku, -item.cantidad);
      }
    });

    // Si era cobro de orden de taller, marcarla como ENTREGADA
    if (params.repairOrderIdToClose) {
      updateRepairStatus(params.repairOrderIdToClose, 'ENTREGADO');
    }

    // Actualizar caja del turno
    const hasRepair = cart.some(i => i.tipo === 'REPARACION_COBRO' || i.repairOrderId);
    const methodKey = params.metodoPago === 'EFECTIVO' ? 'efectivo' : params.metodoPago === 'TARJETA' ? 'tarjeta' : 'bizum';

    setShift(prev => {
      const copy = { ...prev };
      if (hasRepair) {
        copy.totalReparaciones = {
          ...copy.totalReparaciones,
          [methodKey]: copy.totalReparaciones[methodKey] + total,
        };
      } else {
        copy.totalVentasTienda = {
          ...copy.totalVentasTienda,
          [methodKey]: copy.totalVentasTienda[methodKey] + total,
        };
      }
      return copy;
    });

    setInvoices(prev => [...prev, newInvoice]);
    setDoc(doc(db, 'invoices', newInvoice.id), newInvoice).catch(console.error);
    clearCart();
    return newInvoice;
  };

  // Factura Rectificativa
  const createRectificativeInvoice = async (facturaOriginalId: string, motivo: string): Promise<VeriFactuInvoice> => {
    const original = invoices.find(i => i.id === facturaOriginalId || i.numeroFactura === facturaOriginalId);
    if (!original) throw new Error('Factura original no encontrada');

    const rectificativasCount = invoices.filter(i => i.tipo === 'RECTIFICATIVA').length + 1;
    const numeroFactura = `R-2026-${String(rectificativasCount).padStart(4, '0')}`;
    const fechaHora = new Date().toISOString();

    const lastInvoice = invoices[invoices.length - 1];
    const hashAnterior = lastInvoice.hashActual;

    const totalNegativo = -Math.abs(original.total);
    const baseNegativa = -Math.abs(original.baseImponible);
    const cuotaNegativa = -Math.abs(original.cuotaIva);

    const canonicalString = buildVeriFactuCanonicalString({
      cif: BUSINESS_CONFIG.cif,
      numeroFactura,
      fechaHora,
      total: totalNegativo,
      hashAnterior,
    });

    const hashActual = await calculateSha256(canonicalString);
    const qrPayload = `https://verifactu.bizkaia.eus/consulta?cif=${BUSINESS_CONFIG.cif}&num=${numeroFactura}&tot=${totalNegativo.toFixed(2)}&hash=${hashActual.slice(0, 8)}`;

    const rectInvoice: VeriFactuInvoice = {
      id: 'INV-RECT-' + Date.now(),
      numeroFactura,
      tipo: 'RECTIFICATIVA',
      facturaRectificada: original.numeroFactura,
      motivoRectificacion: motivo,
      fechaHora,
      cliente: original.cliente,
      lineas: original.lineas.map(l => ({
        ...l,
        cantidad: -l.cantidad,
        subtotal: -l.subtotal,
      })),
      baseImponible: baseNegativa,
      tipoIva: 21,
      cuotaIva: cuotaNegativa,
      total: totalNegativo,
      metodoPago: original.metodoPago,
      hashAnterior,
      hashActual,
      payloadFirmado: canonicalString,
      qrPayload,
    };

    // Reintegrar stock si fue producto
    original.lineas.forEach(l => {
      const prod = products.find(p => p.sku === l.sku);
      if (prod && prod.categoria === 'ACCESORIO') {
        updateStock(l.sku, l.cantidad);
      }
    });

    setInvoices(prev => [...prev, rectInvoice]);
    setDoc(doc(db, 'invoices', rectInvoice.id), rectInvoice).catch(console.error);
    return rectInvoice;
  };

  // Verificación de integridad de toda la cadena VeriFactu
  const verifyChainIntegrity = async (): Promise<{ valid: boolean; errorIndex?: number; message: string }> => {
    let prevHash = GENESIS_HASH;

    for (let i = 0; i < invoices.length; i++) {
      const inv = invoices[i];
      if (inv.hashAnterior !== prevHash) {
        return {
          valid: false,
          errorIndex: i,
          message: `Ruptura de cadena en factura ${inv.numeroFactura}: hashAnterior no coincide con el hash del bloque previo.`,
        };
      }

      const canonical = buildVeriFactuCanonicalString({
        cif: BUSINESS_CONFIG.cif,
        numeroFactura: inv.numeroFactura,
        fechaHora: inv.fechaHora,
        total: inv.total,
        hashAnterior: inv.hashAnterior,
      });

      const recalculated = await calculateSha256(canonical);
      if (recalculated !== inv.hashActual) {
        return {
          valid: false,
          errorIndex: i,
          message: `Manipulación de datos detectada en ${inv.numeroFactura}: el hash SHA-256 no coincide con su contenido.`,
        };
      }

      prevHash = inv.hashActual;
    }

    return {
      valid: true,
      message: `Cadena VeriFactu 100% íntegra. Todos los ${invoices.length} documentos criptográficamente válidos.`,
    };
  };

  // Cierre de Caja
  const closeShiftWithBlindCount = (desglose: Record<number, number>): CashRegisterShift => {
    let totalFisico = 0;
    Object.entries(desglose).forEach(([valStr, qty]) => {
      totalFisico += parseFloat(valStr) * qty;
    });

    const efectivoEsperado =
      shift.fondoCajaInicial +
      shift.totalVentasTienda.efectivo +
      shift.totalReparaciones.efectivo +
      shift.totalSenales.efectivo -
      shift.totalGastosRetiros;

    const descuadre = Number((totalFisico - efectivoEsperado).toFixed(2));

    const updated: CashRegisterShift = {
      ...shift,
      cerrado: true,
      fechaCierre: new Date().toISOString(),
      desgloseEfectivoCierre: desglose,
      totalEfectivoFisico: Number(totalFisico.toFixed(2)),
      totalEfectivoEsperado: Number(efectivoEsperado.toFixed(2)),
      descuadre,
    };

    setShift(updated);
    setDoc(doc(db, 'shifts', 'current'), updated).catch(console.error);
    return updated;
  };

  const openNewShift = (fondoInicial: number) => {
    const newShift: CashRegisterShift = {
      id: 'TURNO-' + new Date().toISOString().slice(0, 10) + '-' + Date.now().toString().slice(-4),
      fechaApertura: new Date().toISOString(),
      fondoCajaInicial: fondoInicial,
      totalVentasTienda: { efectivo: 0, tarjeta: 0, bizum: 0 },
      totalReparaciones: { efectivo: 0, tarjeta: 0, bizum: 0 },
      totalSenales: { efectivo: 0, tarjeta: 0, bizum: 0 },
      totalGastosRetiros: 0,
      cerrado: false,
    };
    setShift(newShift);
    setDoc(doc(db, 'shifts', 'current'), newShift).catch(console.error);
  };

  const resetToInitialData = () => {
    localStorage.clear();
    setProducts(INITIAL_PRODUCTS);
    setRepairOrders(INITIAL_REPAIR_ORDERS);
    setInvoices(INITIAL_INVOICES);
    setCart([]);
    setShift({
      id: 'TURNO-' + new Date().toISOString().slice(0, 10),
      fechaApertura: new Date().toISOString(),
      fondoCajaInicial: 150.00,
      totalVentasTienda: { efectivo: 0, tarjeta: 34.90, bizum: 0 },
      totalReparaciones: { efectivo: 0, tarjeta: 0, bizum: 0 },
      totalSenales: { efectivo: 50.00, tarjeta: 0, bizum: 0 },
      totalGastosRetiros: 0,
      cerrado: false,
    });
  };

  return (
    <AppContext.Provider
      value={{
        products,
        services,
        repairOrders,
        invoices,
        cart,
        shift,
        darkMode,
        setDarkMode,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        addHydrogelUpsell,
        addRepairOrder,
        updateRepairStatus,
        updateRepairOrder,
        findRepairsByImei,
        processCheckout,
        createRectificativeInvoice,
        verifyChainIntegrity,
        updateStock,
        updateProduct,
        closeShiftWithBlindCount,
        openNewShift,
        resetToInitialData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp debe ser usado dentro de AppProvider');
  return context;
};
