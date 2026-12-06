import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api, errorMessage, type ApiEnvelope } from '@/lib/api';
import { inr } from '@/lib/format';
import { useDebounce } from '@/lib/useDebounce';
import { Button } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { DataTable, PageHeader, Pager, StatusBadge, type Col } from '@/components/ui/DataTable';
import { inputCls, TextArea, TextField } from '@/components/ui/Inputs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
export type PartyKind = 'customers' | 'suppliers';

const blank = { name: '', contactPerson: '', phone: '', whatsapp: '', email: '', gstin: '', pan: '', line1: '', city: '', state: 'Bihar', stateCode: '10', pincode: '', notes: '' };

/** Create/edit form. Exported so the document editor can create a party inline. */
export function PartyForm({ kind, party, onDone }: { kind: PartyKind; party?: Any; onDone: (saved?: Any) => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState(
    party
      ? { ...blank, name: party.name, contactPerson: party.contactPerson || '', phone: party.phone || '', whatsapp: party.whatsapp || '', email: party.email || '', gstin: party.gstin || '', pan: party.pan || '', line1: party.address?.line1 || '', city: party.address?.city || '', state: party.address?.state || '', stateCode: party.address?.stateCode || '', pincode: party.address?.pincode || '', notes: party.notes || '' }
      : blank
  );
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));
  const history = useQuery({
    queryKey: ['party-history', kind, party?._id],
    enabled: Boolean(party),
    queryFn: async () => (await api.get<ApiEnvelope<Any>>(`/${kind}/${party._id}`)).data.data.history,
  });

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name: f.name, contactPerson: f.contactPerson, phone: f.phone, whatsapp: f.whatsapp, email: f.email, gstin: f.gstin, pan: f.pan, notes: f.notes,
        address: { line1: f.line1, city: f.city, state: f.state, stateCode: f.stateCode, pincode: f.pincode },
      };
      const r = party ? await api.put(`/${kind}/${party._id}`, body) : await api.post(`/${kind}`, body);
      return r.data.data;
    },
    onSuccess: (saved) => {
      toast.success(party ? 'Saved' : 'Added');
      qc.invalidateQueries({ queryKey: [kind] });
      onDone(saved);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const h = history.data;
  return (
    <form onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); save.mutate(); }} className="space-y-4">
      <TextField label="Name / Company *" value={f.name} onChange={(e) => set('name', e.target.value)} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Contact person" value={f.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />
        <TextField label="Phone" inputMode="tel" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
        <TextField label="WhatsApp (with country code)" inputMode="tel" placeholder="917274044919" value={f.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} />
        <TextField label="Email" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} />
        <TextField label="GSTIN" value={f.gstin} onChange={(e) => set('gstin', e.target.value.toUpperCase())} />
        <TextField label="PAN" value={f.pan} onChange={(e) => set('pan', e.target.value.toUpperCase())} />
      </div>
      <TextField label="Address" value={f.line1} onChange={(e) => set('line1', e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-4">
        <TextField label="City" value={f.city} onChange={(e) => set('city', e.target.value)} />
        <TextField label="State" value={f.state} onChange={(e) => set('state', e.target.value)} />
        <TextField label="State code" value={f.stateCode} onChange={(e) => set('stateCode', e.target.value)} />
        <TextField label="Pincode" inputMode="numeric" value={f.pincode} onChange={(e) => set('pincode', e.target.value)} />
      </div>
      <TextArea label="Notes" value={f.notes} onChange={(e) => set('notes', e.target.value)} />
      <Button type="submit" full loading={save.isPending}>{party ? 'Save changes' : 'Add'}</Button>

      {party && h && (
        <div className="border border-hairline bg-champagne/40 p-4 text-sm">
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-gold-dark">History</p>
          {h.quotations && <p>Quotations: {h.quotations.count} ({inr(h.quotations.total)})</p>}
          {h.bills && <p>Bills: {h.bills.count} ({inr(h.bills.total)}) · Paid {inr(h.bills.paid)} · Outstanding <strong>{inr(h.bills.outstanding)}</strong></p>}
          {h.purchaseOrders && <p>Purchase orders: {h.purchaseOrders.count} ({inr(h.purchaseOrders.total)})</p>}
        </div>
      )}
    </form>
  );
}

function PartyList({ kind }: { kind: PartyKind }) {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Any | null | 'new'>(null);
  const dq = useDebounce(q);
  const label = kind === 'customers' ? 'Customer' : 'Supplier';

  const list = useQuery({
    queryKey: [kind, dq, page],
    queryFn: async () => {
      const r = await api.get<Any>(`/${kind}`, { params: { page, limit: 20, ...(dq ? { q: dq } : {}) } });
      return { rows: r.data.data as Any[], meta: r.data.meta };
    },
    placeholderData: keepPreviousData,
  });
  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/${kind}/${id}`),
    onSuccess: () => { toast.success('Deleted'); qc.invalidateQueries({ queryKey: [kind] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const columns: Col<Any>[] = [
    { key: 'name', label: 'Name', render: (p) => (<div><p className="font-medium">{p.name}</p><p className="text-xs text-muted">{p.contactPerson || ''}</p></div>), hideOnMobile: true },
    { key: 'phone', label: 'Phone', render: (p) => p.phone || '-' },
    { key: 'gstin', label: 'GSTIN', render: (p) => p.gstin || '-', hideOnMobile: true },
    { key: 'city', label: 'City', render: (p) => p.address?.city || '-' },
    { key: 'st', label: 'Status', render: (p) => <StatusBadge value={p.isActive ? 'paid' : 'cancelled'} />, hideOnMobile: true },
    {
      key: 'a', label: '', align: 'right',
      render: (p) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <button aria-label="Edit" onClick={() => setEditing(p)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline hover:border-gold"><Pencil className="h-4 w-4" /></button>
          <button aria-label="Delete" onClick={() => confirm(`Delete ${p.name}?`) && del.mutate(p._id)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline text-red-700"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-dark" />
          <input className={`${inputCls} pl-9`} placeholder={`Search ${kind}`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add {label.toLowerCase()}</Button>
      </div>
      <DataTable rows={list.data?.rows || []} columns={columns} rowKey={(p) => p._id} loading={list.isLoading} onRowClick={(p) => setEditing(p)} mobileTitle={(p) => p.name} empty={`No ${kind} yet.`} />
      <Pager meta={list.data?.meta} onPage={setPage} />
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? `Add ${label.toLowerCase()}` : label} wide>
        {editing !== null && <PartyForm key={editing === 'new' ? 'new' : editing._id} kind={kind} party={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

export default function PartiesPage() {
  const [tab, setTab] = useState<PartyKind>('customers');
  return (
    <div>
      <PageHeader eyebrow="Contacts" title="Customers & Suppliers" />
      <div role="tablist" className="mb-5 flex gap-2 border-b border-hairline">
        {(['customers', 'suppliers'] as PartyKind[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-[44px] border-b-2 px-4 text-xs font-medium uppercase tracking-[0.18em] ${tab === t ? 'border-gold text-espresso' : 'border-transparent text-muted'}`}>
            {t}
          </button>
        ))}
      </div>
      <PartyList key={tab} kind={tab} />
    </div>
  );
}
