import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Form';
import { ImageUpload } from '@/components/ui/ImageUpload';
import { inputCls, TextArea, TextField } from '@/components/ui/Inputs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

export const SECTION_TYPES: Record<string, string> = {
  table: 'Table (editable headers)',
  clauses: 'Terms list (label + text)',
  bullets: 'Bullet list',
  text: 'Text paragraphs',
  bank: 'Bank details',
  authorisation: 'Signatures / authorisation',
  acceptance: "Customer's acceptance",
  pagebreak: 'Start a new page',
  summary: 'Totals summary (auto)',
  priceSchedule: 'Price schedule (auto)',
  boq: 'Bill of quantities (auto)',
};

let seq = 0;
export const sid = () => `s${Date.now().toString(36)}${++seq}`;

export function newSection(type: string): Any {
  switch (type) {
    case 'table':
      return { id: sid(), type, title: '', columns: [{ label: 'Column 1', align: 'left', weight: 1 }, { label: 'Column 2', align: 'left', weight: 1 }], rows: [['', '']] };
    case 'clauses':
      return { id: sid(), type, title: 'TERMS', rows: [{ label: '1. Term', text: '' }] };
    case 'bullets':
      return { id: sid(), type, title: 'NOTES', items: [''] };
    case 'text':
      return { id: sid(), type, title: 'ADDITIONAL INFORMATION', body: '' };
    case 'bank':
      return { id: sid(), type, title: 'BANK DETAILS', note: '' };
    case 'authorisation':
      return { id: sid(), type, title: 'AUTHORISATION FOR {companyName}', signers: [{ role: 'Approved by', dept: '', name: '', date: '{dateSlash}', signature: null }] };
    case 'acceptance':
      return { id: sid(), type, title: "CUSTOMER'S ACCEPTANCE", body: 'We, {buyerName}, hereby accept this Quotation No. {docNo} dated {date}.' };
    case 'summary':
      return { id: sid(), type, title: '', note: '' };
    case 'priceSchedule':
      return { id: sid(), type, title: '1. PRICE SCHEDULE', note: '' };
    case 'boq':
      return { id: sid(), type, title: '2. BILL OF QUANTITIES & RATES' };
    default:
      return { id: sid(), type: 'pagebreak' };
  }
}

const iconBtn = 'inline-flex h-11 w-11 items-center justify-center border border-hairline disabled:opacity-30';

function TableEditor({ b, set }: { b: Any; set: (p: Any) => void }) {
  const cols: Any[] = b.columns || [];
  const rows: string[][] = (b.rows || []) as string[][];
  const setCol = (i: number, patch: Any) => set({ columns: cols.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const setCell = (r: number, c: number, v: string) => set({ rows: rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)) });
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <div style={{ minWidth: Math.max(520, cols.length * 170) }}>
          <p className="mb-1 text-[10px] uppercase tracking-[0.16em] text-muted">Column headings (edit, add or remove)</p>
          <div className="flex gap-2">
            {cols.map((c, i) => (
              <div key={i} className="w-40 shrink-0 space-y-1 border border-hairline bg-ivory p-2">
                <input className={inputCls} value={c.label} onChange={(e) => setCol(i, { label: e.target.value })} aria-label={`Column ${i + 1} heading`} />
                <div className="flex gap-1">
                  <select className={`${inputCls} !min-h-[40px]`} value={c.align} onChange={(e) => setCol(i, { align: e.target.value })} aria-label="Alignment">
                    <option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option>
                  </select>
                  <input className={`${inputCls} !min-h-[40px] w-14`} inputMode="decimal" value={c.weight} onChange={(e) => setCol(i, { weight: e.target.value })} aria-label="Relative width" title="Relative width" />
                  <button type="button" aria-label="Remove column" disabled={cols.length <= 1} onClick={() => set({ columns: cols.filter((_, j) => j !== i), rows: rows.map((r) => r.filter((_, j) => j !== i)) })} className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-hairline text-red-700 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
            <button type="button" disabled={cols.length >= 12} onClick={() => set({ columns: [...cols, { label: `Column ${cols.length + 1}`, align: 'left', weight: 1 }], rows: rows.map((r) => [...r, '']) })} className="flex w-28 shrink-0 items-center justify-center gap-1 border border-dashed border-gold text-xs uppercase tracking-[0.14em] text-gold-dark disabled:opacity-40"><Plus className="h-4 w-4" /> Column</button>
          </div>

          <p className="mb-1 mt-4 text-[10px] uppercase tracking-[0.16em] text-muted">Rows</p>
          {rows.map((row, r) => (
            <div key={r} className="mb-1.5 flex gap-2">
              {cols.map((_, c) => (
                <input key={c} className={`${inputCls} w-40 shrink-0`} value={row[c] ?? ''} onChange={(e) => setCell(r, c, e.target.value)} aria-label={`Row ${r + 1} column ${c + 1}`} />
              ))}
              <button type="button" aria-label="Remove row" onClick={() => set({ rows: rows.filter((_, i) => i !== r) })} className={`${iconBtn} shrink-0 text-red-700`}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>
      <Button type="button" variant="outline" onClick={() => set({ rows: [...rows, cols.map(() => '')] })}><Plus className="h-4 w-4" /> Add row</Button>
    </div>
  );
}

function Editor({ b, set }: { b: Any; set: (p: Any) => void }) {
  switch (b.type) {
    case 'table':
      return (
        <>
          <TextField label="Heading (leave empty for none)" value={b.title || ''} onChange={(e) => set({ title: e.target.value })} />
          <TableEditor b={b} set={set} />
          <TextArea label="Note under the table" rows={2} value={b.note || ''} onChange={(e) => set({ note: e.target.value })} />
        </>
      );
    case 'clauses':
      return (
        <>
          <TextField label="Heading" value={b.title || ''} onChange={(e) => set({ title: e.target.value })} />
          {(b.rows || []).map((r: Any, i: number) => (
            <div key={i} className="grid gap-2 border border-hairline bg-ivory p-2 sm:grid-cols-[200px_1fr_auto]">
              <input className={inputCls} placeholder="3.1 Price" value={r.label || ''} onChange={(e) => set({ rows: b.rows.map((x: Any, j: number) => (j === i ? { ...x, label: e.target.value } : x)) })} aria-label="Label" />
              <textarea className={`${inputCls} py-2`} rows={2} value={r.text || ''} onChange={(e) => set({ rows: b.rows.map((x: Any, j: number) => (j === i ? { ...x, text: e.target.value } : x)) })} aria-label="Text" />
              <button type="button" aria-label="Remove" onClick={() => set({ rows: b.rows.filter((_: Any, j: number) => j !== i) })} className={`${iconBtn} text-red-700`}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => set({ rows: [...(b.rows || []), { label: '', text: '' }] })}><Plus className="h-4 w-4" /> Add term</Button>
          <TextArea label="Note under the list" rows={2} value={b.note || ''} onChange={(e) => set({ note: e.target.value })} />
        </>
      );
    case 'bullets':
      return (
        <>
          <TextField label="Heading" value={b.title || ''} onChange={(e) => set({ title: e.target.value })} />
          {(b.items || []).map((t: string, i: number) => (
            <div key={i} className="flex gap-2">
              <input className={inputCls} value={t} onChange={(e) => set({ items: b.items.map((x: string, j: number) => (j === i ? e.target.value : x)) })} aria-label={`Line ${i + 1}`} />
              <button type="button" aria-label="Remove line" onClick={() => set({ items: b.items.filter((_: string, j: number) => j !== i) })} className={`${iconBtn} shrink-0 text-red-700`}><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => set({ items: [...(b.items || []), ''] })}><Plus className="h-4 w-4" /> Add line</Button>
        </>
      );
    case 'text':
    case 'acceptance':
      return (
        <>
          <TextField label="Heading" value={b.title || ''} onChange={(e) => set({ title: e.target.value })} />
          <TextArea label={b.type === 'text' ? 'Text (one paragraph per line)' : 'Acceptance wording'} rows={5} value={b.body || ''} onChange={(e) => set({ body: e.target.value })} />
        </>
      );
    case 'bank':
      return (
        <>
          <TextField label="Heading" value={b.title || ''} onChange={(e) => set({ title: e.target.value })} />
          <p className="text-xs text-muted">Bank details come from Settings, so they stay the same on every quotation.</p>
          <TextArea label="Note under the table" rows={2} value={b.note || ''} onChange={(e) => set({ note: e.target.value })} />
        </>
      );
    case 'authorisation':
      return (
        <>
          <TextField label="Heading" value={b.title || ''} onChange={(e) => set({ title: e.target.value })} />
          {(b.signers || []).map((sg: Any, i: number) => {
            const up = (patch: Any) => set({ signers: b.signers.map((x: Any, j: number) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <div key={i} className="space-y-3 border border-hairline bg-ivory p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField label="Role (e.g. Prepared by)" value={sg.role || ''} onChange={(e) => up({ role: e.target.value })} />
                  <TextField label="Department / designation" value={sg.dept || ''} onChange={(e) => up({ dept: e.target.value })} />
                  <TextField label="Name" value={sg.name || ''} onChange={(e) => up({ name: e.target.value })} />
                  <TextField label="Date" value={sg.date || ''} onChange={(e) => up({ date: e.target.value })} />
                </div>
                <ImageUpload label="Signature image" folder="signatures" value={sg.signature} onChange={(v) => up({ signature: v })} hint="PNG with transparent background looks best." />
                <button type="button" onClick={() => set({ signers: b.signers.filter((_: Any, j: number) => j !== i) })} className="text-xs uppercase tracking-[0.14em] text-red-700">Remove this signer</button>
              </div>
            );
          })}
          <Button type="button" variant="outline" disabled={(b.signers || []).length >= 4} onClick={() => set({ signers: [...(b.signers || []), { role: '', dept: '', name: '', date: '{dateSlash}', signature: null }] })}><Plus className="h-4 w-4" /> Add signer</Button>
        </>
      );
    case 'pagebreak':
      return <p className="text-sm text-muted">Everything after this block starts on a new page of the PDF.</p>;
    case 'summary':
    case 'priceSchedule':
      return (
        <>
          {b.type === 'priceSchedule' && <TextField label="Heading" value={b.title || ''} onChange={(e) => set({ title: e.target.value })} />}
          <TextArea label="Note under the section" rows={2} value={b.note || ''} onChange={(e) => set({ note: e.target.value })} />
          <p className="text-xs text-muted">Figures are calculated automatically from your items.</p>
        </>
      );
    case 'boq':
      return (
        <>
          <TextField label="Heading" value={b.title || ''} onChange={(e) => set({ title: e.target.value })} />
          <p className="text-xs text-muted">Tables are built from the parts and items above (edit their headings in “Parts & items”).</p>
        </>
      );
    default:
      return null;
  }
}

export function SectionsEditor({ sections, onChange }: { sections: Any[]; onChange: (s: Any[]) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState('table');
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= sections.length) return;
    const c = [...sections];
    [c[i], c[j]] = [c[j], c[i]];
    onChange(c);
  };
  return (
    <div className="space-y-2">
      {sections.map((b, i) => {
        const isOpen = open === b.id;
        const label = b.title || SECTION_TYPES[b.type] || b.type;
        return (
          <div key={b.id} className="border border-hairline bg-warm-white">
            <div className="flex items-center gap-1 p-1.5">
              <button type="button" onClick={() => setOpen(isOpen ? null : b.id)} className="flex min-h-[44px] flex-1 items-center gap-2 px-2 text-left" aria-expanded={isOpen}>
                {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{b.type === 'pagebreak' ? '— New page —' : label}</span>
                  <span className="block text-[10px] uppercase tracking-[0.16em] text-muted">{SECTION_TYPES[b.type]}</span>
                </span>
              </button>
              <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className={iconBtn}><ArrowUp className="h-4 w-4" /></button>
              <button type="button" aria-label="Move down" disabled={i === sections.length - 1} onClick={() => move(i, 1)} className={iconBtn}><ArrowDown className="h-4 w-4" /></button>
              <button type="button" aria-label="Delete block" onClick={() => confirm('Remove this block?') && onChange(sections.filter((x) => x.id !== b.id))} className={`${iconBtn} text-red-700`}><Trash2 className="h-4 w-4" /></button>
            </div>
            {isOpen && (
              <div className="space-y-3 border-t border-hairline p-3">
                <Editor b={b} set={(patch) => onChange(sections.map((x) => (x.id === b.id ? { ...x, ...patch } : x)))} />
              </div>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap items-end gap-2 pt-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.16em]">Add a block</span>
          <select className={`${inputCls} min-w-[240px]`} value={adding} onChange={(e) => setAdding(e.target.value)}>
            {Object.entries(SECTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <Button type="button" onClick={() => { const nb = newSection(adding); onChange([...sections, nb]); setOpen(nb.id); }}><Plus className="h-4 w-4" /> Add</Button>
      </div>
    </div>
  );
}
