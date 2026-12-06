import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api, errorMessage, type ApiEnvelope } from '@/lib/api';
import { Button } from '@/components/ui/Form';
import { PageHeader } from '@/components/ui/DataTable';
import { TextArea, TextField } from '@/components/ui/Inputs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

export default function SettingsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['settings'], queryFn: async () => (await api.get<ApiEnvelope<Any>>('/settings')).data.data });
  const [s, setS] = useState<Any>(null);

  useEffect(() => {
    if (q.data && !s) {
      const c = q.data.company || {};
      setS({
        name: c.name || '', gstin: c.gstin || '', pan: c.pan || '', phone: (c.phone || []).join(', '), email: c.email || '', website: c.website || '',
        address: c.address || '', state: c.state || '', stateCode: c.stateCode || '', terms: c.terms || '',
        bank: { name: '', accountName: '', accountNumber: '', ifsc: '', branch: '', upi: '', ...(c.bank || {}) },
        prefix: q.data.numbering?.prefix || 'GSE', pad: String(q.data.numbering?.pad || 3),
        validity: String(q.data.documents?.quotationValidityDays || 15), reduceStock: q.data.documents?.reduceStockOnBill !== false,
        wa: { quotation: '', purchaseOrder: '', bill: '', ...(q.data.whatsappTemplates || {}) },
      });
    }
  }, [q.data, s]);

  const save = useMutation({
    mutationFn: () =>
      api.put('/settings', {
        company: {
          name: s.name, gstin: s.gstin, pan: s.pan, email: s.email, website: s.website, address: s.address, state: s.state, stateCode: s.stateCode, terms: s.terms,
          phone: s.phone.split(',').map((x: string) => x.trim()).filter(Boolean), bank: s.bank,
        },
        numbering: { prefix: s.prefix, pad: Number(s.pad) },
        documents: { quotationValidityDays: Number(s.validity), reduceStockOnBill: s.reduceStock },
        whatsappTemplates: s.wa,
      }),
    onSuccess: () => { toast.success('Settings saved'); qc.invalidateQueries({ queryKey: ['settings'] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!s) return <p className="text-sm text-muted">Loading…</p>;
  const set = (k: string, v: Any) => setS((x: Any) => ({ ...x, [k]: v }));
  const setBank = (k: string, v: string) => setS((x: Any) => ({ ...x, bank: { ...x.bank, [k]: v } }));
  const setWa = (k: string, v: string) => setS((x: Any) => ({ ...x, wa: { ...x.wa, [k]: v } }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-6 pb-24">
      <PageHeader eyebrow="Configuration" title="Settings" />

      <section className="space-y-4 border border-hairline bg-warm-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl">Company profile (used on every PDF)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Company name" value={s.name} onChange={(e) => set('name', e.target.value)} />
          <TextField label="Phone numbers (comma separated)" value={s.phone} onChange={(e) => set('phone', e.target.value)} />
          <TextField label="GSTIN" value={s.gstin} onChange={(e) => set('gstin', e.target.value.toUpperCase())} />
          <TextField label="PAN" value={s.pan} onChange={(e) => set('pan', e.target.value.toUpperCase())} />
          <TextField label="Email" value={s.email} onChange={(e) => set('email', e.target.value)} />
          <TextField label="Website" value={s.website} onChange={(e) => set('website', e.target.value)} />
          <TextField label="State" value={s.state} onChange={(e) => set('state', e.target.value)} />
          <TextField label="State code (decides CGST/SGST vs IGST)" value={s.stateCode} onChange={(e) => set('stateCode', e.target.value)} />
        </div>
        <TextArea label="Address" value={s.address} onChange={(e) => set('address', e.target.value)} />
        <TextArea label="Default terms & conditions (one per line)" rows={5} value={s.terms} onChange={(e) => set('terms', e.target.value)} />
      </section>

      <section className="space-y-4 border border-hairline bg-warm-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl">Bank details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Bank" value={s.bank.name || ''} onChange={(e) => setBank('name', e.target.value)} />
          <TextField label="Account name" value={s.bank.accountName || ''} onChange={(e) => setBank('accountName', e.target.value)} />
          <TextField label="Account number" value={s.bank.accountNumber || ''} onChange={(e) => setBank('accountNumber', e.target.value)} />
          <TextField label="IFSC" value={s.bank.ifsc || ''} onChange={(e) => setBank('ifsc', e.target.value.toUpperCase())} />
          <TextField label="Branch" value={s.bank.branch || ''} onChange={(e) => setBank('branch', e.target.value)} />
          <TextField label="UPI ID" value={s.bank.upi || ''} onChange={(e) => setBank('upi', e.target.value)} />
        </div>
      </section>

      <section className="space-y-4 border border-hairline bg-warm-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl">Numbering & documents</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label="Number prefix" value={s.prefix} onChange={(e) => set('prefix', e.target.value.toUpperCase())} />
          <TextField label="Digits in sequence" inputMode="numeric" value={s.pad} onChange={(e) => set('pad', e.target.value)} />
          <TextField label="Quotation valid for (days)" inputMode="numeric" value={s.validity} onChange={(e) => set('validity', e.target.value)} />
        </div>
        <p className="text-xs text-muted">Example: {s.prefix}/QT/2026-27/{String(1).padStart(Number(s.pad) || 3, '0')} (restarts each financial year). You can also type any number by hand when creating a document.</p>
        <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" checked={s.reduceStock} onChange={(e) => set('reduceStock', e.target.checked)} /> Reduce product stock when a bill is finalized</label>
      </section>

      <section className="space-y-4 border border-hairline bg-warm-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl">WhatsApp message templates</h2>
        <p className="text-xs text-muted">Variables: {'{customer}'} {'{docNo}'} {'{amount}'} {'{validTill}'}</p>
        <TextArea label="Quotation" value={s.wa.quotation} onChange={(e) => setWa('quotation', e.target.value)} />
        <TextArea label="Purchase order" value={s.wa.purchaseOrder} onChange={(e) => setWa('purchaseOrder', e.target.value)} />
        <TextArea label="Bill" value={s.wa.bill} onChange={(e) => setWa('bill', e.target.value)} />
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 flex justify-end border-t border-hairline bg-ivory/95 px-4 py-3 backdrop-blur-md md:left-[72px] lg:left-64">
        <Button type="submit" loading={save.isPending} className="w-full sm:w-auto">Save settings</Button>
      </div>
    </form>
  );
}
