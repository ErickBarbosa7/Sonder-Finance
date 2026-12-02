/** Resumen previo al envío (021 · CA-4): subtotal, IVA, total, entrega, pago y vigencia. */
export interface SummaryInput {
  subtotal: number;
  tax: number;
  total: number;
  taxRate: number;
  deliveryDays: number | null;
  paymentTerms: string;
  validUntil: string;
}

export type SummaryRow = { label: string; kind: 'money' | 'text' | 'date'; value: number | string; strong?: boolean };

export function buildSummary(i: SummaryInput): SummaryRow[] {
  return [
    { label: 'Subtotal', kind: 'money', value: i.subtotal },
    { label: `IVA ${i.taxRate}%`, kind: 'money', value: i.tax },
    { label: 'Total con IVA', kind: 'money', value: i.total, strong: true },
    { label: 'Entrega', kind: 'text', value: `${i.deliveryDays ?? 0} días` },
    { label: 'Pago', kind: 'text', value: i.paymentTerms.trim() },
    { label: 'Vigencia', kind: 'date', value: i.validUntil },
  ];
}
