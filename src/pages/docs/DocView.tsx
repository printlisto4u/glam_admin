import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, CheckCheck, Copy, Download, ExternalLink, FileText, MessageCircle, Pencil, Plus, Receipt, Trash2 } from 'lucide-react';
import { api, errorMessage, type ApiEnvelope } from '@/lib/api';
import { fmtDate, inr, toPaise } from '@/lib/format';
import type { KindConfig } from '@/lib/kinds';
import { Button } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/DataTable';
import { inputCls, Select, TextField } from '@/components/ui/Inputs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

function PaymentForm({ billId, balance, onDone }: { billId: string; balance: number; onDone: () => void }) {
  const [amount, setAmount] = useState(String(balance / 100));
  const [method, setMethod] = useState('upi');
  const [reference, setReference] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const m = useMutation({
    mutationFn: () => api.post(`/bills/${billId}/payments`, { amount: toPaise(amount), method, reference, date }),
    onSuccess: () => { toast.success('Payment recorded'); onDone(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="space-y-4">
      <p className="text-sm text-muted">Balance due: <strong className="text-espresso">{inr(balance)}</strong></p>
      <TextField label="Amount (₹)" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Method" value={method} onChange={(e) => setMethod(e.target.value)}>
          {['cash', 'upi', 'card', 'bank_transfer', 'cheque', 'other'].map((x) => <option key={x} value={x}>{x.replace('_', ' ')}</option>)}
        </Select>
        <TextField label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <TextField label="Reference / UTR" value={reference} onChange={(e) => setReference(e.target.value)} />
      <Button type="submit" full loading={m.isPending}>Record payment</Button>
    </form>
  );
}

export default function DocView({ cfg }: { cfg: KindConfig }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const isBill = cfg.kind === 'bill';

  const q = useQuery({
    queryKey: ['doc', cfg.path, id],
    queryFn: async () => (await api.get<ApiEnvelope<Any>>(`/${cfg.path}/${id}`)).data.data,
  });
  const d = q.data;
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['doc', cfg.path, id] });
    qc.invalidateQueries({ queryKey: [cfg.path] });
  };

  const fetchPdf = async () => {
    const r = await api.get(`/${cfg.path}/${id}/pdf`, { responseType: 'blob' });
    return new Blob([r.data], { type: 'application/pdf' });
  };
  const openPdf = async () => {
    const win = window.open('', '_blank'); // open synchronously so the popup is not blocked
    setBusy('pdf');
    try {
      const url = URL.createObjectURL(await fetchPdf());
      if (win) win.location.href = url;
      else window.location.href = url;
    } catch (e) {
      win?.close();
      toast.error(errorMessage(e, 'Could not create PDF'));
    } finally {
      setBusy('');
    }
  };
  const downloadPdf = async () => {
    setBusy('dl');
    try {
      const url = URL.createObjectURL(await fetchPdf());
      const a = document.createElement('a');
      a.href = url;
      a.download = `${String(d.number).replace(/[^A-Za-z0-9._-]+/g, '_')}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) {
      toast.error(errorMessage(e, 'Could not create PDF'));
    } finally {
      setBusy('');
    }
  };
  const whatsapp = async () => {
    try {
      const r = await api.get<ApiEnvelope<Any>>(`/${cfg.path}/${id}/whatsapp`);
      const w = r.data.data;
      if (w.missingPhone) toast('No phone saved for this party. Pick the contact in WhatsApp.', { icon: 'ℹ️' });
      window.open(w.url, '_blank', 'noopener');
      toast(w.hint, { duration: 7000, icon: '📎' });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const run = async (label: string, fn: () => Promise<any>, ok: string, after?: (r: any) => void) => {
    setBusy(label);
    try {
      const r = await fn();
      toast.success(ok);
      refresh();
      after?.(r);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  if (q.isLoading) return <p className="text-sm text-muted">Loading…</p>;
  if (!d) return <p className="text-sm text-red-700">{cfg.single} not found.</p>;

  const t = d.totals || {};
  const balance = Math.max(0, (t.grandTotal || 0) - (d.amountPaid || 0));
  const snap = d[cfg.partyPath === 'suppliers' ? 'supplierSnapshot' : 'customerSnapshot'] || {};

  // Group items for display
  const groups: { name: string; items: Any[] }[] = [];
  d.items.forEach((it: Any) => {
    const g = it.group || '';
    const last = groups[groups.length - 1];
    if (last && last.name === g) last.items.push(it);
    else groups.push({ name: g, items: [it] });
  });

  return (
    <div className="space-y-6 pb-10">
      <Link to={`/${cfg.path}`} className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-gold-dark"><ArrowLeft className="h-3.5 w-3.5" /> {cfg.title}</Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold">{cfg.single}</p>
          <h1 className="font-serif text-3xl font-medium sm:text-4xl">{d.number}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge value={d.status} />
            {isBill && <StatusBadge value={d.paymentStatus} />}
            {d.shared?.sharedAt && <span className="inline-flex items-center gap-1 text-xs text-emerald-700"><CheckCheck className="h-3.5 w-3.5" /> Shared {fmtDate(d.shared.sharedAt)} by {d.shared.sharedByName}</span>}
          </div>
        </div>
        <p className="font-serif text-4xl font-medium text-gold-dark">{inr(t.grandTotal)}</p>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2 border border-hairline bg-warm-white p-3">
        <Button variant="outline" onClick={openPdf} loading={busy === 'pdf'}><ExternalLink className="h-4 w-4" /> View PDF</Button>
        <Button variant="outline" onClick={downloadPdf} loading={busy === 'dl'}><Download className="h-4 w-4" /> Download PDF</Button>
        <Button variant="outline" onClick={whatsapp}><MessageCircle className="h-4 w-4 text-emerald-700" /> WhatsApp</Button>
        <Button variant="outline" onClick={() => run('share', () => api.post(`/${cfg.path}/${id}/share`, { shared: !d.shared?.sharedAt }), d.shared?.sharedAt ? 'Share cleared' : 'Marked as shared')}>
          <CheckCheck className="h-4 w-4" /> {d.shared?.sharedAt ? 'Unmark shared' : 'Mark as shared'}
        </Button>
        <Button variant="outline" onClick={() => navigate(`/${cfg.path}/${id}/edit`)}><Pencil className="h-4 w-4" /> Edit</Button>
        <Button variant="outline" onClick={() => run('dup', () => api.post(`/${cfg.path}/${id}/duplicate`), 'Duplicated', (r) => navigate(`/${cfg.path}/${r.data.data._id}`))}><Copy className="h-4 w-4" /> Duplicate</Button>
        {cfg.kind === 'quotation' && (
          d.convertedToBill
            ? <Button variant="outline" onClick={() => navigate(`/bills/${d.convertedToBill}`)}><Receipt className="h-4 w-4" /> Open bill</Button>
            : <Button onClick={() => confirm('Create a bill from this quotation?') && run('conv', () => api.post(`/quotations/${id}/convert-to-bill`), 'Bill created', (r) => navigate(`/bills/${r.data.data.billId}`))}><Receipt className="h-4 w-4" /> Convert to bill</Button>
        )}
        <Button variant="danger" onClick={() => confirm(`Delete ${d.number}?`) && run('del', () => api.delete(`/${cfg.path}/${id}`), 'Deleted', () => navigate(`/${cfg.path}`))}><Trash2 className="h-4 w-4" /> Delete</Button>
      </div>
      <p className="-mt-3 text-xs text-muted">WhatsApp opens a pre-filled chat. Download the PDF, attach it manually in WhatsApp, then press Send.</p>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="border border-hairline bg-warm-white p-4 text-sm">
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-gold-dark">{cfg.partyLabel}</p>
          <p className="font-medium">{snap.name}</p>
          <p className="text-muted">{snap.address}</p>
          {snap.gstin && <p>GSTIN: {snap.gstin}</p>}
          {snap.phone && <p>Tel: {snap.phone}</p>}
        </div>
        <div className="border border-hairline bg-warm-white p-4 text-sm">
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-gold-dark">Details</p>
          <p>Date: {fmtDate(d.date)}</p>
          {d[cfg.extraDate.key] && <p>{cfg.extraDate.label}: {fmtDate(d[cfg.extraDate.key])}</p>}
          <p>Tax: {d.interState ? 'IGST (inter-state)' : 'CGST + SGST'}</p>
          {d.subject && <p className="mt-1">Subject: {d.subject}</p>}
          {d.referenceNo && <p>Ref: {d.referenceNo}</p>}
        </div>
        <div className="border border-hairline bg-warm-white p-4 text-sm">
          <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-gold-dark">Status</p>
          <select className={inputCls} value={d.status} onChange={(e) => run('st', () => api.patch(`/${cfg.path}/${id}/status`, { status: e.target.value }), 'Status updated')} aria-label="Change status">
            {cfg.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {isBill && <p className="mt-2 text-xs text-muted">Finalizing a bill reduces product stock. Cancelling restores it.</p>}
          {cfg.kind === 'purchase-order' && <p className="mt-2 text-xs text-muted">Marking as received adds the quantities to product stock.</p>}
        </div>
      </div>

      {(cfg.kind === 'quotation' || d.billTo?.name || d.billTo?.address || d.shipTo?.name || d.shipTo?.address) && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="border border-hairline bg-warm-white p-4 text-sm">
            <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-gold-dark">Bill To</p>
            <p className="font-medium">{d.billTo?.name || snap.name || '-'}</p>
            {(d.billTo?.address || snap.address) && <p className="text-muted">{d.billTo?.address || snap.address}</p>}
            {(d.billTo?.gstin || snap.gstin) && <p>GSTIN: {d.billTo?.gstin || snap.gstin}</p>}
            {d.billTo?.stateCode && <p>State Code: {d.billTo.stateCode}</p>}
          </div>
          <div className="border border-hairline bg-warm-white p-4 text-sm">
            <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-gold-dark">Ship To / Project Site</p>
            <p className="font-medium">{d.shipTo?.name || '-'}</p>
            {d.shipTo?.address && <p className="text-muted">{d.shipTo.address}</p>}
            {d.shipTo?.contact && <p>Site Contact: {d.shipTo.contact}</p>}
          </div>
        </div>
      )}

      {/* Items */}
      <div className="overflow-x-auto border border-hairline bg-warm-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-champagne/60 text-[11px] uppercase tracking-[0.14em] text-muted">
            <tr><th className="px-3 py-2 text-left">Item</th><th className="px-3 py-2 text-right">Qty</th><th className="px-3 py-2 text-right">Rate</th><th className="px-3 py-2 text-right">Disc</th><th className="px-3 py-2 text-right">GST</th><th className="px-3 py-2 text-right">Total</th></tr>
          </thead>
          <tbody>
            {groups.map((g, gi) => (
              <GroupRows key={gi} g={g} />
            ))}
          </tbody>
        </table>
      </div>

      {Array.isArray(d.parts) && d.parts.some((p: Any) => p.footnote) && (
        <div className="space-y-1.5 border border-hairline bg-warm-white p-4 text-xs text-muted">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-gold-dark">Table Notes</p>
          {d.parts.filter((p: Any) => p.footnote).map((p: Any) => (
            <p key={p.code}><span className="font-medium text-ink">Part {p.code}:</span> {p.footnote}</p>
          ))}
        </div>
      )}

      <div className="ml-auto max-w-sm space-y-1.5 text-sm">
        {t.discount > 0 && <Row label="Discount" value={`- ${inr(t.discount)}`} />}
        <Row label="Taxable value" value={inr(t.taxable)} />
        {d.interState ? <Row label="IGST" value={inr(t.igst)} /> : (<><Row label="CGST" value={inr(t.cgst)} /><Row label="SGST" value={inr(t.sgst)} /></>)}
        {t.roundOff !== 0 && <Row label="Round off" value={inr(t.roundOff)} />}
        <div className="flex justify-between bg-gold-gradient px-3 py-2 font-medium"><span className="uppercase tracking-[0.14em]">Total</span><span>{inr(t.grandTotal)}</span></div>
        {isBill && (<><Row label="Paid" value={inr(d.amountPaid)} /><Row label="Balance due" value={inr(balance)} bold /></>)}
      </div>

      {isBill && (
        <div className="border border-hairline bg-warm-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-2xl">Payments</h2>
            <Button onClick={() => setPayOpen(true)} disabled={balance <= 0 || d.status === 'cancelled'}><Plus className="h-4 w-4" /> Record payment</Button>
          </div>
          {d.payments?.length ? (
            <ul className="divide-y divide-hairline/60 text-sm">
              {d.payments.map((p: Any) => (
                <li key={p._id} className="flex items-center justify-between gap-3 py-2">
                  <span><strong>{inr(p.amount)}</strong> · {String(p.method).replace('_', ' ')} · {fmtDate(p.date)} {p.reference && <span className="text-muted">· {p.reference}</span>}</span>
                  <button aria-label="Remove payment" onClick={() => confirm('Remove this payment?') && run('vp', () => api.delete(`/bills/${id}/payments/${p._id}`), 'Payment removed')} className="inline-flex h-11 w-11 items-center justify-center text-red-700"><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">No payments yet.</p>}
          <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record payment">
            <PaymentForm billId={id!} balance={balance} onDone={() => { setPayOpen(false); refresh(); }} />
          </Modal>
        </div>
      )}

      {(d.notes || d.terms) && (
        <div className="grid gap-4 lg:grid-cols-2 text-sm">
          {d.notes && <div className="border border-hairline bg-warm-white p-4"><p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-gold-dark">Notes</p><p className="whitespace-pre-line">{d.notes}</p></div>}
          {d.terms && <div className="border border-hairline bg-warm-white p-4"><p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-gold-dark">Terms</p><p className="whitespace-pre-line">{d.terms}</p></div>}
        </div>
      )}
      <p className="flex items-center gap-2 text-xs text-muted"><FileText className="h-3.5 w-3.5" /> PDF is generated on demand from the latest data.</p>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return <div className={`flex justify-between ${bold ? 'font-semibold' : ''}`}><span className="text-muted">{label}</span><span>{value}</span></div>;
}

function GroupRows({ g }: { g: { name: string; items: Any[] } }) {
  return (
    <>
      {g.name && <tr className="bg-champagne/40"><td colSpan={6} className="px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em]">{g.name}</td></tr>}
      {g.items.map((i, idx) => (
        <tr key={idx} className="border-t border-hairline/60">
          <td className="px-3 py-2"><p className="font-medium">{i.name}</p>{i.description && <p className="text-xs text-muted">{i.description}</p>}{i.hsn && <p className="text-[11px] text-muted">HSN {i.hsn}</p>}</td>
          <td className="px-3 py-2 text-right">{i.qty} {i.unit}</td>
          <td className="px-3 py-2 text-right">{inr(i.rate)}</td>
          <td className="px-3 py-2 text-right">{i.discountPercent ? `${i.discountPercent}%` : '-'}</td>
          <td className="px-3 py-2 text-right">{i.gstPercent}%</td>
          <td className="px-3 py-2 text-right font-medium">{inr(i.total)}</td>
        </tr>
      ))}
    </>
  );
}
