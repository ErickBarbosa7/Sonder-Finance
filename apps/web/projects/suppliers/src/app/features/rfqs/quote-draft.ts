/** Borrador de cotización en el dispositivo (021 · CA-2). Nunca rompe el formulario si el almacenamiento falla. */
export interface QuoteDraft {
  prices: Record<number, number>;
  itemNotes: Record<number, string>;
  taxRate: number;
  deliveryDays: number | null;
  paymentTerms: string;
  validUntil: string;
  notes: string;
}

const key = (rfqId: number) => `sonder.supplier.quote-draft.${rfqId}`;

export function loadDraft(rfqId: number, storage: Pick<Storage, 'getItem'> = localStorage): QuoteDraft | null {
  try {
    const raw = storage.getItem(key(rfqId));
    return raw ? (JSON.parse(raw) as QuoteDraft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(rfqId: number, draft: QuoteDraft, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(key(rfqId), JSON.stringify(draft));
  } catch {
    /* sin almacenamiento: el borrador es opcional */
  }
}

export function clearDraft(rfqId: number, storage: Pick<Storage, 'removeItem'> = localStorage): void {
  try {
    storage.removeItem(key(rfqId));
  } catch {
    /* nada que limpiar */
  }
}
