export async function calculateSha256(message: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(message);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

export function buildVeriFactuCanonicalString(params: {
  cif: string;
  numeroFactura: string;
  fechaHora: string;
  total: number;
  hashAnterior: string;
}): string {
  return `CIF=${params.cif}|NUM=${params.numeroFactura}|FECHA=${params.fechaHora}|TOTAL=${params.total.toFixed(2)}|PREV=${params.hashAnterior}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return isoString;
  }
}

export function formatDateOnly(isoString: string): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
  } catch {
    return isoString;
  }
}

export function checkWarrantyStatus(fechaEntregaIso?: string, mesesGarantia: number = 3): {
  enGarantia: boolean;
  diasRestantes: number;
  fechaFin: Date;
} {
  if (!fechaEntregaIso) {
    return { enGarantia: false, diasRestantes: 0, fechaFin: new Date() };
  }
  const fEntrega = new Date(fechaEntregaIso);
  const fFin = new Date(fEntrega);
  fFin.setMonth(fFin.getMonth() + mesesGarantia);

  const hoy = new Date();
  const diffTime = fFin.getTime() - hoy.getTime();
  const diasRestantes = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return {
    enGarantia: diasRestantes > 0,
    diasRestantes: Math.max(0, diasRestantes),
    fechaFin: fFin,
  };
}
