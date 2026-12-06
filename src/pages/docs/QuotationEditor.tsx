import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { api, errorMessage, type ApiEnvelope } from '@/lib/api';
import { useAuth } from '@/auth/AuthContext';
import { computeTotals, inr, isoDate, toPaise, toRupeeStr } from '@/lib/format';
import { KINDS } from '@/lib/kinds';
import { Button } from '@/components/ui/Form';
import { ImageUpload } from '@/components/ui/ImageUpload';
import { PageHeader } from '@/components/ui/DataTable';
import { inputCls, Select, TextArea, TextField } from '@/components/ui/Inputs';
import { PartyPicker, ProductPicker } from './DocEditor';
import { SectionsEditor, sid } from './SectionsEditor';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

const cfg = KINDS.quotation;
const STANDARD_COLS: Record<string, string> = {
  sn: 'Sr.', sku: 'Model No.', name: 'Description', hsn: 'HSN/SAC', qty: 'Qty', unit: 'Unit',
  rate: 'Unit Rate (₹)', discount: 'Disc %', gst: 'GST %', amount: 'Amount (₹)', total: 'Total (₹)',
};

interface Row {
  key: string; part: string; product?: string; group: string; name: string; sku: string; hsn: string; description: string;
  qty: string; unit: string; rate: string; discountPercent: string; gstPercent: string; extra: Record<string, string>;
}
let seq = 0;
const rk = () => `q${++seq}`;
const blankRow = (part: string, over: Partial<Row> = {}): Row => ({ key: rk(), part, group: '', name: '', sku: '', hsn: '', description: '', qty: '1', unit: 'Nos', rate: '', discountPercent: '0', gstPercent: '18', extra: {}, ...over });

const withIds = (sections: Any[] = []) => sections.map((s) => ({ ...s, id: sid() }));
const formatPartyAddr = (a: Any) => (typeof a === 'string' ? a : [a?.line1, a?.line2, a?.city, a?.state, a?.pincode].filter(Boolean).join(', '));

export default function QuotationEditor() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const settings = useQuery({ queryKey: ['settings'], queryFn: async () => (await api.get<ApiEnvelope<Any>>('/settings')).data.data });
  const tpl = useQuery({ queryKey: ['qtemplate'], queryFn: async () => (await api.get<ApiEnvelope<Any>>('/quotations/template/default')).data.data });
  const existing = useQuery({ queryKey: ['doc', 'quotations', id], enabled: editing, queryFn: async () => (await api.get<ApiEnvelope<Any>>(`/quotations/${id}`)).data.data });

  const [ready, setReady] = useState(false);
  const [party, setParty] = useState<Any | null>(null);
  const [f, setF] = useState({ number: '', date: isoDate(new Date()), validTill: '', supply: 'auto', referenceNo: '', placeOfSupply: '', productName: '', systemType: '', subtitle: '', introNote: '' });
  const [details, setDetails] = useState<{ label: string; value: string }[]>([]);
  const [brandLogo, setBrandLogo] = useState<Any | null>(null);
  const [billTo, setBillTo] = useState({ name: '', address: '', gstin: '', stateCode: '' });
  const [billToTouched, setBillToTouched] = useState(false);
  const [shipTo, setShipTo] = useState({ name: '', address: '', contact: '' });
  const copyBuyerToBillTo = (p: Any) => {
    if (!p) return;
    setBillTo({ name: p.name || '', address: formatPartyAddr(p.address), gstin: p.gstin || '', stateCode: p.address?.stateCode || '' });
  };
  const onSelectParty = (p: Any) => {
    setParty(p);
    if (!billToTouched && p) copyBuyerToBillTo(p);
  };
  const [parts, setParts] = useState<Any[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [sections, setSections] = useState<Any[]>([]);
  const set = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));

  // Initialise from the saved template (new) or the quotation (edit)
  useEffect(() => {
    if (ready) return;
    if (!editing && tpl.data) {
      const t = tpl.data.template;
      setF((s) => ({ ...s, subtitle: t.subtitle || '', introNote: t.introNote || '', productName: t.productName || '', systemType: t.systemType || '' }));
      setDetails((t.details || []).map((x: Any) => ({ ...x })));
      setBrandLogo(t.brandLogo || null);
      setParts((t.parts || []).map((p: Any) => ({ ...p, columns: p.columns.map((c: Any) => ({ ...c })) })));
      setSections(withIds(t.sections));
      setRows((t.parts || []).slice(0, 1).map((p: Any) => blankRow(p.code)));
      setReady(true);
    }
    const d = existing.data;
    if (editing && d && tpl.data) {
      setParty(d.party || null);
      setF({
        number: d.number, date: isoDate(d.date), validTill: isoDate(d.validTill), supply: d.interState ? 'inter' : 'intra',
        referenceNo: d.referenceNo || '', placeOfSupply: d.placeOfSupply || '', productName: d.productName || '', systemType: d.systemType || '',
        subtitle: d.subtitle || '', introNote: d.introNote || '',
      });
      setDetails((d.details || []).map((x: Any) => ({ label: x.label || '', value: x.value || '' })));
      setBrandLogo(d.brandLogo?.url ? d.brandLogo : null);
      setBillTo({ name: d.billTo?.name || '', address: d.billTo?.address || '', gstin: d.billTo?.gstin || '', stateCode: d.billTo?.stateCode || '' });
      if (d.billTo?.name || d.billTo?.address || d.billTo?.gstin) setBillToTouched(true);
      setShipTo({ name: d.shipTo?.name || '', address: d.shipTo?.address || '', contact: d.shipTo?.contact || '' });
      const p = d.parts && d.parts.length ? d.parts : tpl.data.template.parts;
      setParts(p.map((x: Any) => ({ ...x, columns: x.columns.map((c: Any) => ({ ...c })) })));
      setSections(withIds(d.sections && d.sections.length ? d.sections : tpl.data.template.sections));
      setRows(
        d.items.map((i: Any) => ({
          key: rk(), part: i.part || p[0].code, product: i.product, group: i.group || '', name: i.name, sku: i.sku || '', hsn: i.hsn || '', description: i.description || '',
          qty: String(i.qty), unit: i.unit || 'Nos', rate: toRupeeStr(i.rate) || '0', discountPercent: String(i.discountPercent || 0), gstPercent: String(i.gstPercent ?? 18), extra: i.extra || {},
        }))
      );
      setReady(true);
    }
  }, [ready, editing, tpl.data, existing.data]);

  const interState =
    f.supply === 'inter' ? true : f.supply === 'intra' ? false : Boolean(party?.address?.stateCode && settings.data?.company?.stateCode && party.address.stateCode !== settings.data.company.stateCode);
  const calc = useMemo(
    () => computeTotals(rows.map((r) => ({ qty: Number(r.qty), rate: toPaise(r.rate), discountPercent: Number(r.discountPercent), gstPercent: Number(r.gstPercent) })), interState),
    [rows, interState]
  );

  const updPart = (code: string, patch: Any) => setParts((ps) => ps.map((p) => (p.code === code ? { ...p, ...patch } : p)));
  const upd = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const moveRow = (key: string, dir: -1 | 1) =>
    setRows((rs) => {
      const i = rs.findIndex((r) => r.key === key);
      const code = rs[i].part;
      let j = i + dir;
      while (j >= 0 && j < rs.length && rs[j].part !== code) j += dir;
      if (j < 0 || j >= rs.length) return rs;
      const c = [...rs];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const addPart = () => {
    const used = new Set(parts.map((p) => p.code));
    const code = 'ABCDEFGH'.split('').find((c) => !used.has(c));
    if (!code) return;
    const columns = ['sn', 'sku', 'name', 'qty', 'unit', 'rate', 'amount'].map((k) => ({ key: k, label: STANDARD_COLS[k] }));
    setParts((ps) => [...ps, { code, title: `Part ${code}`, description: '', boqHeading: `2.${ps.length + 1} Part ${code}`, summaryLabel: `Part ${code}`, hsn: '', lumpSum: false, columns, totalLabel: 'Total (Taxable Value)', grandLabel: `Grand Total \u2013 Part ${code}`, footnote: '' }]);
    setRows((rs) => [...rs, blankRow(code)]);
  };
  const removePart = (code: string) => {
    if (parts.length <= 1) return toast.error('Keep at least one part');
    if (!confirm(`Remove Part ${code} and its items?`)) return;
    setParts((ps) => ps.filter((p) => p.code !== code));
    setRows((rs) => rs.filter((r) => r.part !== code));
  };

  const buildTemplate = () => ({
    subtitle: f.subtitle, introNote: f.introNote, productName: f.productName, systemType: f.systemType,
    details: details.filter((d) => d.label.trim()), brandLogo: brandLogo || null,
    parts, sections: sections.map(({ id: _id, ...s }) => s),
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!party) throw new Error('Select a customer');
      const items = rows.filter((r) => r.name.trim());
      if (!items.length) throw new Error('Add at least one item');
      const body: Any = {
        number: f.number || undefined, date: f.date || undefined, validTill: f.validTill || null, party: party._id,
        interState: f.supply === 'auto' ? undefined : f.supply === 'inter', referenceNo: f.referenceNo, placeOfSupply: f.placeOfSupply,
        ...buildTemplate(), shipTo, ...(billTo.name || billTo.address || billTo.gstin || billTo.stateCode ? { billTo } : {}),
        items: items.map((r) => ({
          product: r.product || undefined, part: r.part, group: r.group, name: r.name, sku: r.sku, hsn: r.hsn, description: r.description,
          qty: Number(r.qty), unit: r.unit || 'Nos', rate: toPaise(r.rate), discountPercent: Number(r.discountPercent) || 0, gstPercent: Number(r.gstPercent) || 0,
          extra: Object.fromEntries(Object.entries(r.extra).filter(([, v]) => v)),
        })),
      };
      const r = editing ? await api.put(`/quotations/${id}`, body) : await api.post('/quotations', body);
      return r.data.data;
    },
    onSuccess: (d) => {
      toast.success('Quotation saved');
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['doc', 'quotations', d._id] });
      navigate(`/quotations/${d._id}`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const saveTemplate = useMutation({
    mutationFn: () => api.put('/quotations/template/default', buildTemplate()),
    onSuccess: () => { toast.success('Saved as the default for new quotations'); qc.invalidateQueries({ queryKey: ['qtemplate'] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const resetTemplate = useMutation({
    mutationFn: () => api.delete('/quotations/template/default'),
    onSuccess: () => { toast.success('Default template reset. Open a new quotation to see it.'); qc.invalidateQueries({ queryKey: ['qtemplate'] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!ready) return <p className="text-sm text-muted">Loading…</p>;
  const groups = Array.from(new Set(['Outdoor Units', 'Indoor Units', 'Accessories', ...rows.map((r) => r.group).filter(Boolean)]));

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-6 pb-28">
      <PageHeader eyebrow="Sales" title={editing ? 'Edit quotation' : 'New quotation'} />

      <section className="space-y-4 border border-hairline bg-warm-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl">Buyer & dates</h2>
        <p className="text-xs text-muted">The vendor is always your company (from Settings). The buyer is the customer you pick.</p>
        <PartyPicker cfg={cfg} value={party} onChange={onSelectParty} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField label="Quotation no." value={f.number} onChange={(e) => set('number', e.target.value)} placeholder="Auto" />
          <TextField label="Date" type="date" value={f.date} onChange={(e) => set('date', e.target.value)} />
          <TextField label="Valid till" type="date" value={f.validTill} onChange={(e) => set('validTill', e.target.value)} />
          <Select label="Tax type" value={f.supply} onChange={(e) => set('supply', e.target.value)}>
            <option value="auto">Auto (by state)</option><option value="intra">CGST + SGST</option><option value="inter">IGST</option>
          </Select>
        </div>
      </section>

      <section className="space-y-4 border border-hairline bg-warm-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl">Product & header</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Product / system (dynamic)" value={f.productName} onChange={(e) => set('productName', e.target.value)} placeholder="Fujitsu General VRF" />
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.16em]">System type</span>
            <input className={inputCls} list="systypes" value={f.systemType} onChange={(e) => set('systemType', e.target.value)} placeholder="Hot & Cold  /  Cooling Only" />
            <datalist id="systypes"><option value="Hot & Cold" /><option value="Cooling Only" /></datalist>
          </label>
          <TextField label="Reference / enquiry no." value={f.referenceNo} onChange={(e) => set('referenceNo', e.target.value)} />
          <TextField label="Place of supply" value={f.placeOfSupply} onChange={(e) => set('placeOfSupply', e.target.value)} placeholder="Bihar (State Code: 10)" />
        </div>
        <TextField label="Subtitle under the title" value={f.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
        <TextArea label="Opening paragraph" rows={4} value={f.introNote} onChange={(e) => set('introNote', e.target.value)} />
        <p className="text-xs text-muted">Placeholders you can type anywhere: {'{product} {systemType} {docNo} {date} {buyerName} {buyerGstin} {companyName}'}</p>

        <ImageUpload label="Brand logo (shown top-right, e.g. General)" folder="branding" value={brandLogo} onChange={setBrandLogo} hint="Upload the General logo once, then use “Save as default template”." />

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-[0.16em]">Header table rows (Project, Make, Price basis…)</p>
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
            <legend className="px-1 text-xs font-medium uppercase tracking-[0.16em]">Bill to (auto-filled from buyer)</legend>
            {party && (
              <div className="flex justify-end">
                <button type="button" onClick={() => { setBillToTouched(false); copyBuyerToBillTo(party); }} className="text-[11px] uppercase tracking-[0.14em] text-gold-deep underline">
                  Copy from Buyer
                </button>
              </div>
            )}
            <TextField label="Name" value={billTo.name} onChange={(e) => { setBillToTouched(true); setBillTo({ ...billTo, name: e.target.value }); }} />
            <TextField label="Address" value={billTo.address} onChange={(e) => { setBillToTouched(true); setBillTo({ ...billTo, address: e.target.value }); }} />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="GSTIN" value={billTo.gstin} onChange={(e) => { setBillToTouched(true); setBillTo({ ...billTo, gstin: e.target.value.toUpperCase() }); }} />
              <TextField label="State code" value={billTo.stateCode} onChange={(e) => { setBillToTouched(true); setBillTo({ ...billTo, stateCode: e.target.value }); }} placeholder="10" />
            </div>
          </fieldset>
          <fieldset className="space-y-3 border border-hairline p-3">
            <legend className="px-1 text-xs font-medium uppercase tracking-[0.16em]">Ship to / project site</legend>
            <TextField label="Name" value={shipTo.name} onChange={(e) => setShipTo({ ...shipTo, name: e.target.value })} />
            <TextField label="Address" value={shipTo.address} onChange={(e) => setShipTo({ ...shipTo, address: e.target.value })} />
            <TextField label="Site contact" value={shipTo.contact} onChange={(e) => setShipTo({ ...shipTo, contact: e.target.value })} />
          </fieldset>
        </div>
      </section>

      {/* Parts & items */}
      <section className="space-y-5 border border-hairline bg-warm-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl">Parts & items</h2>
          <Button type="button" variant="outline" onClick={addPart} disabled={parts.length >= 8}><Plus className="h-4 w-4" /> Add part</Button>
        </div>
        <datalist id="groups">{groups.map((g) => <option key={g} value={g.toUpperCase()} />)}</datalist>

        {parts.map((p) => {
          const pr = rows.filter((r) => r.part === p.code);
          const customCols = p.columns.filter((c: Any) => !STANDARD_COLS[c.key]);
          const missing = Object.keys(STANDARD_COLS).filter((k) => !p.columns.some((c: Any) => c.key === k));
          return (
            <div key={p.code} className="space-y-4 border border-gold/40 bg-ivory p-3 sm:p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl">Part {p.code}</h3>
                <button type="button" onClick={() => removePart(p.code)} className="text-xs uppercase tracking-[0.14em] text-red-700">Remove part</button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Name in price schedule" value={p.title || ''} onChange={(e) => updPart(p.code, { title: e.target.value })} />
                <TextField label="Short description" value={p.description || ''} onChange={(e) => updPart(p.code, { description: e.target.value })} />
                <TextField label="Table heading (BOQ)" value={p.boqHeading || ''} onChange={(e) => updPart(p.code, { boqHeading: e.target.value })} />
                <TextField label="Label in totals summary" value={p.summaryLabel || ''} onChange={(e) => updPart(p.code, { summaryLabel: e.target.value })} />
                <TextField label="HSN / SAC" value={p.hsn || ''} onChange={(e) => updPart(p.code, { hsn: e.target.value })} />
                <label className="flex min-h-[44px] items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={Boolean(p.lumpSum)} onChange={(e) => updPart(p.code, { lumpSum: e.target.checked })} /> Lump sum (taxes included)</label>
                {!p.lumpSum && <TextField label="Subtotal label" value={p.totalLabel || ''} onChange={(e) => updPart(p.code, { totalLabel: e.target.value })} />}
                <TextField label="Grand total label" value={p.grandLabel || ''} onChange={(e) => updPart(p.code, { grandLabel: e.target.value })} />
              </div>
              <TextField label="Note under the table" value={p.footnote || ''} onChange={(e) => updPart(p.code, { footnote: e.target.value })} />

              {/* Editable table headers */}
              <div>
                <p className="mb-1.5 text-xs font-medium uppercase tracking-[0.16em]">Table headers (rename, remove, add)</p>
                <div className="flex flex-wrap gap-2">
                  {p.columns.map((c: Any, i: number) => (
                    <div key={c.key} className="flex items-center gap-1 border border-hairline bg-warm-white p-1">
                      <input className={`${inputCls} !min-h-[40px] w-32`} value={c.label} onChange={(e) => updPart(p.code, { columns: p.columns.map((x: Any, j: number) => (j === i ? { ...x, label: e.target.value } : x)) })} aria-label={`Header ${c.key}`} />
                      <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => { const cs = [...p.columns]; [cs[i - 1], cs[i]] = [cs[i], cs[i - 1]]; updPart(p.code, { columns: cs }); }} className="inline-flex h-10 w-8 items-center justify-center disabled:opacity-30">‹</button>
                      <button type="button" aria-label="Move right" disabled={i === p.columns.length - 1} onClick={() => { const cs = [...p.columns]; [cs[i + 1], cs[i]] = [cs[i], cs[i + 1]]; updPart(p.code, { columns: cs }); }} className="inline-flex h-10 w-8 items-center justify-center disabled:opacity-30">›</button>
                      <button type="button" aria-label="Remove column" disabled={p.columns.length <= 1} onClick={() => updPart(p.code, { columns: p.columns.filter((_: Any, j: number) => j !== i) })} className="inline-flex h-10 w-8 items-center justify-center text-red-700 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {missing.length > 0 && (
                    <select className={`${inputCls} max-w-[220px]`} value="" onChange={(e) => e.target.value && updPart(p.code, { columns: [...p.columns, { key: e.target.value, label: STANDARD_COLS[e.target.value] }] })} aria-label="Add standard column">
                      <option value="">+ Add standard column…</option>
                      {missing.map((k) => <option key={k} value={k}>{STANDARD_COLS[k]}</option>)}
                    </select>
                  )}
                  <Button type="button" variant="outline" disabled={p.columns.length >= 14} onClick={() => updPart(p.code, { columns: [...p.columns, { key: `c_${Date.now().toString(36)}`, label: 'New column' }] })}><Plus className="h-4 w-4" /> Custom column</Button>
                </div>
              </div>

              <ProductPicker onPick={(prod) => setRows((rs) => [...rs.filter((r) => r.name || r.rate || r.part !== p.code), blankRow(p.code, { product: prod._id, group: (prod.category?.name || '').toUpperCase(), name: prod.name, sku: prod.sku || '', hsn: prod.hsn || p.hsn || '', unit: prod.unit || 'Nos', rate: toRupeeStr(prod.price) || '0', gstPercent: String(prod.gstPercent ?? 18) })])} />

              <div className="space-y-3">
                {pr.map((r) => {
                  const gi = rows.indexOf(r);
                  return (
                    <div key={r.key} className="border border-hairline bg-warm-white p-3">
                      <div className="grid gap-2 sm:grid-cols-[200px_1fr_auto]">
                        <input className={inputCls} list="groups" placeholder="Group (e.g. OUT DOOR UNITS)" value={r.group} onChange={(e) => upd(r.key, { group: e.target.value })} aria-label="Group" />
                        <input className={inputCls} placeholder="Item name *" value={r.name} onChange={(e) => upd(r.key, { name: e.target.value })} aria-label="Item name" />
                        <div className="flex gap-1">
                          <button type="button" aria-label="Move up" onClick={() => moveRow(r.key, -1)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline"><ArrowUp className="h-4 w-4" /></button>
                          <button type="button" aria-label="Move down" onClick={() => moveRow(r.key, 1)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline"><ArrowDown className="h-4 w-4" /></button>
                          <button type="button" aria-label="Remove line" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} className="inline-flex h-11 w-11 items-center justify-center border border-hairline text-red-700"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </div>
                      <input className={`${inputCls} mt-2`} placeholder="Description (optional)" value={r.description} onChange={(e) => upd(r.key, { description: e.target.value })} aria-label="Description" />
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                        {([['Model no.', 'sku', 'text'], ['HSN', 'hsn', 'text'], ['Unit', 'unit', 'text'], ['Qty', 'qty', 'decimal'], ['Rate ₹', 'rate', 'decimal'], ['Disc %', 'discountPercent', 'decimal'], ['GST %', 'gstPercent', 'decimal']] as const).map(([label, key, mode]) => (
                          <label key={key} className="block">
                            <span className="mb-1 block text-[10px] uppercase tracking-[0.16em] text-muted">{label}</span>
                            <input className={inputCls} inputMode={mode === 'decimal' ? 'decimal' : 'text'} value={r[key]} onChange={(e) => upd(r.key, { [key]: e.target.value } as Partial<Row>)} />
                          </label>
                        ))}
                        {customCols.map((c: Any) => (
                          <label key={c.key} className="block">
                            <span className="mb-1 block truncate text-[10px] uppercase tracking-[0.16em] text-muted">{c.label}</span>
                            <input className={inputCls} value={r.extra[c.key] || ''} onChange={(e) => upd(r.key, { extra: { ...r.extra, [c.key]: e.target.value } })} />
                          </label>
                        ))}
                      </div>
                      <p className="mt-1 text-right text-sm">Line total <strong>{inr(calc.lines[gi]?.total)}</strong></p>
                    </div>
                  );
                })}
                <Button type="button" variant="outline" onClick={() => setRows((rs) => [...rs, blankRow(p.code, { hsn: p.hsn || '', gstPercent: p.lumpSum ? '0' : '18', unit: p.lumpSum ? 'Lot' : 'Nos' })])}><Plus className="h-4 w-4" /> Add line to Part {p.code}</Button>
              </div>
            </div>
          );
        })}

        <div className="ml-auto max-w-sm space-y-1.5 border-t border-hairline pt-4 text-sm">
          <Line label="Taxable value" value={inr(calc.totals.taxable)} />
          {interState ? <Line label="IGST" value={inr(calc.totals.igst)} /> : (<><Line label="CGST" value={inr(calc.totals.cgst)} /><Line label="SGST" value={inr(calc.totals.sgst)} /></>)}
          <div className="flex items-center justify-between bg-gold-gradient px-3 py-2.5 font-medium"><span className="uppercase tracking-[0.14em]">Total</span><span className="text-lg">{inr(calc.totals.grandTotal)}</span></div>
        </div>
      </section>

      {/* Sections */}
      <section className="space-y-3 border border-hairline bg-warm-white p-4 sm:p-6">
        <h2 className="font-serif text-2xl">Pages & sections</h2>
        <p className="text-xs text-muted">Commercial terms, scope matrix, documents list, bank details, enclosures, signatures and acceptance. Add your own tables, pages or terms, reorder, edit or delete. General terms &amp; conditions are not included by default.</p>
        <SectionsEditor sections={sections} onChange={setSections} />
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-ivory/95 px-4 py-3 backdrop-blur-md md:left-[72px] lg:left-64">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {isAdmin && (
              <>
                <Button type="button" variant="outline" loading={saveTemplate.isPending} onClick={() => confirm('Use the header text, parts, tables, terms and signatures of this quotation as the default for all new quotations?') && saveTemplate.mutate()}><Save className="h-4 w-4" /> <span className="hidden sm:inline">Save as default template</span><span className="sm:hidden">Default</span></Button>
                <Button type="button" variant="ghost" loading={resetTemplate.isPending} onClick={() => confirm('Reset the default template to the built-in one?') && resetTemplate.mutate()} aria-label="Reset default template"><RotateCcw className="h-4 w-4" /></Button>
              </>
            )}
          </div>
          <div className="flex flex-1 justify-end gap-2 sm:flex-none">
            <p className="mr-2 hidden items-center text-sm text-muted md:flex">Total <strong className="ml-1 text-espresso">{inr(calc.totals.grandTotal)}</strong></p>
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
            <Button type="submit" loading={save.isPending}>Save quotation</Button>
          </div>
        </div>
      </div>
    </form>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between"><span className="text-muted">{label}</span><span>{value}</span></div>;
}
