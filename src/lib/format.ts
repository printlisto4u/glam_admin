export const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

/** paise -> "₹ 1,23,456" (decimals only when needed) */
export const inr = (paise: number | undefined | null) => {
  const p = Math.round(Number(paise || 0));
  return `\u20B9 ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(p / 100)}`;
};

export const toPaise = (v: string | number) => Math.round(Number(v || 0) * 100);
export const toRupeeStr = (paise: number | undefined) => (paise ? String(paise / 100) : '');

export const fmtDate = (d?: string | Date | null) => {
  if (!d) return '';
  const dt = new Date(d);
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const isoDate = (d?: string | Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export interface LineInput {
  qty: number;
  rate: number; // paise
  discountPercent: number;
  gstPercent: number;
}

/** Mirrors the server maths (display only; the server is authoritative). */
export function computeTotals(items: LineInput[], interState: boolean) {
  const t = { subtotal: 0, discount: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0, roundOff: 0, grandTotal: 0 };
  const lines = items.map((it) => {
    const gross = Math.round((Number(it.qty) || 0) * (Number(it.rate) || 0));
    const disc = Math.round((gross * (Number(it.discountPercent) || 0)) / 100);
    const taxable = gross - disc;
    const gst = Math.round((taxable * (Number(it.gstPercent) || 0)) / 100);
    t.subtotal += gross;
    t.discount += disc;
    t.taxable += taxable;
    if (interState) t.igst += gst;
    else {
      const c = Math.floor(gst / 2);
      t.cgst += c;
      t.sgst += gst - c;
    }
    return { taxable, total: taxable + gst };
  });
  t.tax = t.cgst + t.sgst + t.igst;
  const exact = t.taxable + t.tax;
  t.grandTotal = Math.round(exact / 100) * 100;
  t.roundOff = t.grandTotal - exact;
  return { lines, totals: t };
}
