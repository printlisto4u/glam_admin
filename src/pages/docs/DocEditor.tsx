import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import { api, errorMessage, type ApiEnvelope } from '@/lib/api';
import { computeTotals, inr, isoDate, toPaise, toRupeeStr } from '@/lib/format';
import { useDebounce } from '@/lib/useDebounce';
import type { KindConfig } from '@/lib/kinds';
import { Button } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/DataTable';
import { inputCls, Select, TextArea, TextField } from '@/components/ui/Inputs';
import { PartyForm } from '../Parties';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

interface Row {
  key: string; product?: string; group: string; name: string; sku: string; hsn: string; description: string;
  qty: string; unit: string; rate: string; discountPercent: string; gstPercent: string;
}

let seq = 0;
const newKey = () => `r${++seq}`;
const blankRow = (): Row => ({ key: newKey(), group: '', name: '', sku: '', hsn: '', description: '', qty: '1', unit: 'Nos', rate: '', discountPercent: '0', gstPercent: '18' });

export function PartyPicker({ cfg, value, onChange }: { cfg: KindConfig; value: Any | null; onChange: (p: Any | null) => void }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const dq = useDebounce(q, 250);
  const res = useQuery({
    queryKey: ['party-pick', cfg.partyPath, dq],
    enabled: open,
    queryFn: async () => (await api.get<ApiEnvelope<Any[]>>(`/${cfg.partyPath}`, { params: { q: dq || undefined, limit: 8 } })).data.data,
  });

  if (value) {
    return (
      <div className="flex items-start justify-between gap-3 border border-hairline bg-warm-white p-3 text-sm">
        <div>
          <p className="font-medium">{value.name}</p>
          <p className="text-xs text-muted">{[value.phone, value.gstin, value.address?.city].filter(Boolean).join(' · ') || 'No details yet'}</p>
        </div>
        <button type="button" onClick={() => onChange(null)} aria-label="Change party" className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-hairline"><X className="h-4 w-4" /></button>
      </div>
    );
  }
  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-dark" />
          <input className={`${inputCls} pl-9`} placeholder={`Search ${cfg.partyLabel.toLowerCase()}…`} value={q} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} />
        </div>
        <Button type="button" variant="outline" onClick={() => setCreating(true)}><UserPlus className="h-4 w-4" /> New</Button>
      </div>
      {open && (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto border border-gold/50 bg-warm-white shadow-warm-md">
          {res.isLoading && <li className="px-3 py-3 text-sm text-muted">Searching…</li>}
          {res.data?.map((p) => (
            <li key={p._id}>
              <button type="button" className="block min-h-[44px] w-full px-3 py-2 text-left text-sm hover:bg-champagne/50" onClick={() => { onChange(p); setOpen(false); setQ(''); }}>
                <span className="font-medium">{p.name}</span> <span className="text-xs text-muted">{p.phone || ''}</span>
              </button>
            </li>
          ))}
          {res.data && !res.data.length && <li className="px-3 py-3 text-sm text-muted">No match. Use “New” to add one.</li>}
          <li><button type="button" className="min-h-[40px] w-full border-t border-hairline px-3 text-xs uppercase tracking-[0.16em] text-muted" onClick={() => setOpen(false)}>Close</button></li>
        </ul>
      )}
      <Modal open={creating} onClose={() => setCreating(false)} title={`New ${cfg.partyLabel.toLowerCase()}`} wide>
        <PartyForm kind={cfg.partyPath} onDone={(saved) => { setCreating(false); if (saved) onChange(saved); }} />
      </Modal>
    </div>
  );
}

export function ProductPicker({ onPick }: { onPick: (p: Any) => void }) {
  const [q, setQ] = useState('');
  const dq = useDebounce(q, 250);
  const res = useQuery({
    queryKey: ['product-pick', dq],
    enabled: dq.length > 0,
    queryFn: async () => (await api.get<ApiEnvelope<Any[]>>('/products', { params: { q: dq, limit: 8, active: 'true' } })).data.data,
  });
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-dark" />
      <input className={`${inputCls} pl-9`} placeholder="Search products to add (name, SKU)…" value={q} onChange={(e) => setQ(e.target.value)} />
      {dq && (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto border border-gold/50 bg-warm-white shadow-warm-md">
          {res.isLoading && <li className="px-3 py-3 text-sm text-muted">Searching…</li>}
          {res.data?.map((p) => (
            <li key={p._id}>
              <button type="button" className="flex min-h-[44px] w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-champagne/50" onClick={() => { onPick(p); setQ(''); }}>
                <span><span className="font-medium">{p.name}</span> <span className="text-xs text-muted">{p.category?.name}</span></span>
                <span className="shrink-0 text-xs">{inr(p.price)}</span>
              </button>
            </li>
          ))}
          {res.data && !res.data.length && <li className="px-3 py-3 text-sm text-muted">No product found. Add a custom line instead.</li>}
        </ul>
      )}
    </div>
  );
}

export default function DocEditor({ cfg }: { cfg: KindConfig }) {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const settings = useQuery({ queryKey: ['settings'], queryFn: async () => (await api.get<ApiEnvelope<Any>>('/settings')).data.data });
  const existing = useQuery({
    queryKey: ['doc', cfg.path, id],
    enabled: editing,
    queryFn: async () => (await api.get<ApiEnvelope<Any>>(`/${cfg.path}/${id}`)).data.data,
  });

  const [party, setParty] = useState<Any | null>(null);
  const [f, setF] = useState({
    number: '', date: isoDate(new Date()), extra: '', supply: 'auto' as 'auto' | 'intra' | 'inter',
    subject: '', subtitle: '', introTitle: '', introNote: '', referenceNo: '', placeOfSupply: '', paymentTerms: '',
    notes: '', terms: '',
  });
  const [details, setDetails] = useState<{ label: string; value: string }[]>([]);
  const [billTo, setBillTo] = useState({ name: '', address: '', gstin: '' });
  const [shipTo, setShipTo] = useState({ name: '', address: '', contact: '' });
  const [rows, setRows] = useState<Row[]>([blankRow()]);
  const [loaded, setLoaded] = useState(!editing);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  // Defaults for a new document
  useEffect(() => {
    if (editing || !settings.data) return;
    setF((s) => ({ ...s, terms: s.terms || settings.data.company?.terms || '' }));
  }, [editing, settings.data]);

  // Populate when editing
  useEffect(() => {
    const d = existing.data;
    if (!d || loaded) return;
    setParty(d.party || null);
    setF({
      number: d.number, date: isoDate(d.date), extra: isoDate(d[cfg.extraDate.key]),
      supply: d.interState ? 'inter' : 'intra',
      subject: d.subject || '', subtitle: d.subtitle || '', introTitle: d.introTitle || '', introNote: d.introNote || '',
      referenceNo: d.referenceNo || '', placeOfSupply: d.placeOfSupply || '', paymentTerms: d.paymentTerms || '',
      notes: d.notes || '', terms: d.terms || '',
    });
    setDetails((d.details || []).map((x: Any) => ({ label: x.label || '', value: x.value || '' })));
    setBillTo({ name: d.billTo?.name || '', address: d.billTo?.address || '', gstin: d.billTo?.gstin || '' });
    setShipTo({ name: d.shipTo?.name || '', address: d.shipTo?.address || '', contact: d.shipTo?.contact || '' });
    setRows(
      d.items.map((i: Any) => ({
        key: newKey(), product: i.product, group: i.group || '', name: i.name, sku: i.sku || '', hsn: i.hsn || '', description: i.description || '',
        qty: String(i.qty), unit: i.unit || 'Nos', rate: toRupeeStr(i.rate) || '0', discountPercent: String(i.discountPercent || 0), gstPercent: String(i.gstPercent ?? 18),
      }))
    );
    setLoaded(true);
  }, [existing.data, loaded, cfg]);

  const upd = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const move = (i: number, dir: -1 | 1) =>
    setRows((rs) => {
      const j = i + dir;
      if (j < 0 || j >= rs.length) return rs;
      const c = [...rs];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  const interState =
    f.supply === 'inter' ? true : f.supply === 'intra' ? false : Boolean(party?.address?.stateCode && settings.data?.company?.stateCode && party.address.stateCode !== settings.data.company.stateCode);

  const calc = useMemo(
    () => computeTotals(rows.map((r) => ({ qty: Number(r.qty), rate: toPaise(r.rate), discountPercent: Number(r.discountPercent), gstPercent: Number(r.gstPercent) })), interState),
    [rows, interState]
  );

  const groups = useMemo(() => Array.from(new Set(['Outdoor Units', 'Indoor Units', 'Accessories', ...rows.map((r) => r.group).filter(Boolean)])), [rows]);

  const save = useMutation({
    mutationFn: async () => {
      if (!party) throw new Error(`Select a ${cfg.partyLabel.toLowerCase()}`);
      const items = rows.filter((r) => r.name.trim());
      if (!items.length) throw new Error('Add at least one item');
      const body: Any = {
        number: f.number || undefined, date: f.date || undefined, [cfg.extraDate.key]: f.extra || null,
        party: party._id, interState: f.supply === 'auto' ? undefined : f.supply === 'inter',
        subject: f.subject, subtitle: f.subtitle, introTitle: f.introTitle, introNote: f.introNote, referenceNo: f.referenceNo,
        placeOfSupply: f.placeOfSupply, paymentTerms: f.paymentTerms, notes: f.notes, terms: f.terms,
        details: details.filter((d) => d.label.trim()),
        shipTo, ...(billTo.name ? { billTo } : {}),
        items: items.map((r) => ({
          product: r.product || undefined, group: r.group, name: r.name, sku: r.sku, hsn: r.hsn, description: r.description,
          qty: Number(r.qty), unit: r.unit || 'Nos', rate: toPaise(r.rate), discountPercent: Number(r.discountPercent) || 0, gstPercent: Number(r.gstPercent) || 0,
        })),
      };
      const r = editing ? await api.put(`/${cfg.path}/${id}`, body) : await api.post(`/${cfg.path}`, body);
      return r.data.data;
    },
    onSuccess: (d) => {
      toast.success(`${cfg.single} saved`);
      qc.invalidateQueries({ queryKey: [cfg.path] });
      qc.invalidateQueries({ queryKey: ['doc', cfg.path, d._id] });
      navigate(`/${cfg.path}/${d._id}`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (editing && !loaded) return <p className="text-sm text-muted">Loading…</p>;

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-6 pb-24">
      <PageHeader eyebrow={cfg.eyebrow} title={editing ? `Edit ${cfg.single.toLowerCase()}` : `New ${cfg.single.toLowerCase()}`} />

      <section className="space-y-4 border border-hairline bg-warm-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl">{cfg.partyLabel} & dates</h2>
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-[0.16em]">{cfg.partyLabel} *</p>
          <PartyPicker cfg={cfg} value={party} onChange={setParty} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField label={`${cfg.single} no.`} value={f.number} onChange={(e) => set('number', e.target.value)} placeholder="Auto" />
          <TextField label="Date" type="date" value={f.date} onChange={(e) => set('date', e.target.value)} />
          <TextField label={cfg.extraDate.label} type="date" value={f.extra} onChange={(e) => set('extra', e.target.value)} />
          <Select label="Tax type" value={f.supply} onChange={(e) => set('supply', e.target.value)}>
            <option value="auto">Auto (by state)</option>
            <option value="intra">CGST + SGST (same state)</option>
            <option value="inter">IGST (other state)</option>
          </Select>
        </div>
      </section>

      <section className="space-y-4 border border-hairline bg-warm-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl">Document details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Subject" value={f.subject} onChange={(e) => set('subject', e.target.value)} placeholder="FULL DUTY - VC5 & J4L SERIES" />
          <TextField label="Subtitle (under the title)" value={f.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
          <TextField label="Reference no." value={f.referenceNo} onChange={(e) => set('referenceNo', e.target.value)} />
          <TextField label="Place of supply" value={f.placeOfSupply} onChange={(e) => set('placeOfSupply', e.target.value)} />
          <TextField label="Intro heading" value={f.introTitle} onChange={(e) => set('introTitle', e.target.value)} placeholder="EQUIPMENT - 78 HP" />
          <TextField label="Payment terms" value={f.paymentTerms} onChange={(e) => set('paymentTerms', e.target.value)} placeholder="100 % Advance along with Purchase order" />
        </div>
        <TextArea label="Intro paragraph" value={f.introNote} onChange={(e) => set('introNote', e.target.value)} />

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-[0.16em]">Extra header rows (e.g. Project, Make, Price basis)</p>
            <Button type="button" variant="outline" onClick={() => setDetails((d) => [...d, { label: '', value: '' }])}><Plus className="h-4 w-4" /> Row</Button>
          </div>
          {details.map((d, i) => (
            <div key={i} className="mb-2 grid grid-cols-[1fr_1.6fr_auto] gap-2">
              <input className={inputCls} placeholder="Label" value={d.label} onChange={(e) => setDetails((ds) => ds.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <input className={inputCls} placeholder="Value" value={d.value} onChange={(e) => setDetails((ds) => ds.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
              <button type="button" aria-label="Remove row" onClick={() => setDetails((ds) => ds.filter((_, j) => j !== i))} className="inline-flex h-11 w-11 items-center justify-center border border-hairline text-red-700"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <fieldset className="space-y-3 border border-hairline p-3">
            <legend className="px-1 text-xs font-medium uppercase tracking-[0.16em]">Bill to (optional override)</legend>
            <TextField label="Name" value={billTo.name} onChange={(e) => setBillTo({ ...billTo, name: e.target.value })} />
            <TextField label="Address" value={billTo.address} onChange={(e) => setBillTo({ ...billTo, address: e.target.value })} />
            <TextField label="GSTIN" value={billTo.gstin} onChange={(e) => setBillTo({ ...billTo, gstin: e.target.value.toUpperCase() })} />
          </fieldset>
          <fieldset className="space-y-3 border border-hairline p-3">
            <legend className="px-1 text-xs font-medium uppercase tracking-[0.16em]">Ship to / delivery address</legend>
            <TextField label="Name" value={shipTo.name} onChange={(e) => setShipTo({ ...shipTo, name: e.target.value })} />
            <TextField label="Address" value={shipTo.address} onChange={(e) => setShipTo({ ...shipTo, address: e.target.value })} />
            <TextField label="Site contact" value={shipTo.contact} onChange={(e) => setShipTo({ ...shipTo, contact: e.target.value })} />
          </fieldset>
        </div>
      </section>

      <section className="space-y-4 border border-hairline bg-warm-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl">Items</h2>
          <Button type="button" variant="outline" onClick={() => setRows((r) => [...r, blankRow()])}><Plus className="h-4 w-4" /> Custom line</Button>
        </div>
        <ProductPicker
          onPick={(p) =>
            setRows((rs) => {
              const row: Row = { key: newKey(), product: p._id, group: (p.category?.name || '').toUpperCase(), name: p.name, sku: p.sku || '', hsn: p.hsn || '', description: '', qty: '1', unit: p.unit || 'Nos', rate: toRupeeStr(p.price) || '0', discountPercent: '0', gstPercent: String(p.gstPercent ?? 18) };
              const onlyBlank = rs.length === 1 && !rs[0].name && !rs[0].rate;
              return onlyBlank ? [row] : [...rs, row];
            })
          }
        />
        <datalist id="groups">{groups.map((g) => <option key={g} value={g.toUpperCase()} />)}</datalist>

        <div className="space-y-3">
          {rows.map((r, i) => (
            <div key={r.key} className="border border-hairline bg-ivory p-3">
              <div className="grid gap-2 sm:grid-cols-[200px_1fr_auto]">
                <input className={inputCls} list="groups" placeholder="Group (e.g. OUT DOOR UNITS)" value={r.group} onChange={(e) => upd(r.key, { group: e.target.value })} aria-label="Group" />
                <input className={inputCls} placeholder="Item name *" value={r.name} onChange={(e) => upd(r.key, { name: e.target.value })} aria-label="Item name" />
                <div className="flex gap-1">
                  <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" aria-label="Move down" disabled={i === rows.length - 1} onClick={() => move(i, 1)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" aria-label="Remove line" onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.key !== r.key) : [blankRow()]))} className="inline-flex h-11 w-11 items-center justify-center border border-hairline text-red-700"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <input className={`${inputCls} mt-2`} placeholder="Description (optional)" value={r.description} onChange={(e) => upd(r.key, { description: e.target.value })} aria-label="Description" />
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {([
                  ['HSN', 'hsn', 'text'], ['Unit', 'unit', 'text'], ['Qty', 'qty', 'decimal'], ['Rate ₹', 'rate', 'decimal'], ['Disc %', 'discountPercent', 'decimal'], ['GST %', 'gstPercent', 'decimal'],
                ] as const).map(([label, key, mode]) => (
                  <label key={key} className="block">
                    <span className="mb-1 block text-[10px] uppercase tracking-[0.16em] text-muted">{label}</span>
                    <input className={inputCls} inputMode={mode === 'decimal' ? 'decimal' : 'text'} value={r[key]} onChange={(e) => upd(r.key, { [key]: e.target.value } as Partial<Row>)} />
                  </label>
                ))}
                <div className="col-span-2 flex flex-col justify-end sm:col-span-4 lg:col-span-1">
                  <span className="mb-1 block text-[10px] uppercase tracking-[0.16em] text-muted">Line total</span>
                  <p className="flex min-h-[44px] items-center justify-end font-medium">{inr(calc.lines[i]?.total)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="ml-auto max-w-sm space-y-1.5 border-t border-hairline pt-4 text-sm">
          {calc.totals.discount > 0 && <Line label="Discount" value={`- ${inr(calc.totals.discount)}`} />}
          <Line label="Taxable value" value={inr(calc.totals.taxable)} />
          {interState ? <Line label="IGST" value={inr(calc.totals.igst)} /> : (<><Line label="CGST" value={inr(calc.totals.cgst)} /><Line label="SGST" value={inr(calc.totals.sgst)} /></>)}
          {calc.totals.roundOff !== 0 && <Line label="Round off" value={inr(calc.totals.roundOff)} />}
          <div className="flex items-center justify-between bg-gold-gradient px-3 py-2.5 font-medium text-espresso">
            <span className="uppercase tracking-[0.14em]">Grand total</span>
            <span className="text-lg">{inr(calc.totals.grandTotal)}</span>
          </div>
        </div>
      </section>

      <section className="grid gap-4 border border-hairline bg-warm-white p-4 sm:p-6 lg:grid-cols-2">
        <TextArea label="Notes" rows={5} value={f.notes} onChange={(e) => set('notes', e.target.value)} />
        <TextArea label="Terms & conditions (one per line)" rows={5} value={f.terms} onChange={(e) => set('terms', e.target.value)} />
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-hairline bg-ivory/95 px-4 py-3 backdrop-blur-md md:left-[72px] lg:left-64">
        <p className="hidden text-sm text-muted sm:block">Total <strong className="text-espresso">{inr(calc.totals.grandTotal)}</strong></p>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button type="button" variant="outline" className="flex-1" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" className="flex-1" loading={save.isPending}>Save {cfg.single.toLowerCase()}</Button>
        </div>
      </div>
    </form>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between"><span className="text-muted">{label}</span><span>{value}</span></div>
  );
}
