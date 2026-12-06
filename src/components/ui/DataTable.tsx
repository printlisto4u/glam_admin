import type { ReactNode } from 'react';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface Col<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right' | 'center';
  hideOnMobile?: boolean;
  className?: string;
}

interface Props<T> {
  rows: T[];
  columns: Col<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  /** Heading of each card on mobile. */
  mobileTitle: (row: T) => ReactNode;
  empty?: ReactNode;
  loading?: boolean;
}

/** Table on tablet/desktop, card list on mobile. */
export function DataTable<T>({ rows, columns, rowKey, onRowClick, mobileTitle, empty, loading }: Props<T>) {
  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-14 animate-pulse border border-hairline bg-champagne/40" />
        ))}
      </div>
    );
  }
  if (!rows.length) {
    return <div className="border border-hairline bg-warm-white p-10 text-center text-sm text-muted">{empty || 'Nothing here yet.'}</div>;
  }
  const align = (a?: string) => (a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left');
  return (
    <>
      <div className="hidden overflow-x-auto border border-hairline bg-warm-white md:block">
        <table className="w-full text-sm">
          <thead className="bg-champagne/60 text-[11px] uppercase tracking-[0.16em] text-muted">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={clsx('px-4 py-3 font-medium', align(c.align), c.className)}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={rowKey(r)}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={clsx('border-t border-hairline/60', onRowClick && 'cursor-pointer hover:bg-champagne/30')}
              >
                {columns.map((c) => (
                  <td key={c.key} className={clsx('px-4 py-3 align-middle', align(c.align), c.className)}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li
            key={rowKey(r)}
            onClick={onRowClick ? () => onRowClick(r) : undefined}
            className={clsx('border border-hairline bg-warm-white p-4', onRowClick && 'cursor-pointer active:bg-champagne/40')}
          >
            <div className="font-medium">{mobileTitle(r)}</div>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
              {columns
                .filter((c) => !c.hideOnMobile)
                .map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-[10px] uppercase tracking-[0.16em] text-muted">{c.label}</dt>
                    <dd className="truncate">{c.render(r)}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Pager({ meta, onPage }: { meta?: { page: number; pages: number; total: number }; onPage: (p: number) => void }) {
  if (!meta || meta.pages <= 1) return meta ? <p className="mt-3 text-xs text-muted">{meta.total} total</p> : null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span className="text-muted">
        Page {meta.page} of {meta.pages} &middot; {meta.total} total
      </span>
      <div className="flex gap-2">
        <button disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline disabled:opacity-40" aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline disabled:opacity-40" aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const tone: Record<string, string> = {
    draft: 'bg-stone-100 text-stone-700', sent: 'bg-sky-50 text-sky-800', accepted: 'bg-emerald-50 text-emerald-800',
    rejected: 'bg-red-50 text-red-800', expired: 'bg-amber-50 text-amber-800', received: 'bg-emerald-50 text-emerald-800',
    cancelled: 'bg-red-50 text-red-800', finalized: 'bg-sky-50 text-sky-800', paid: 'bg-emerald-50 text-emerald-800',
    partial: 'bg-amber-50 text-amber-800', unpaid: 'bg-red-50 text-red-800',
  };
  return <span className={clsx('inline-block px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.12em]', tone[value] || 'bg-stone-100 text-stone-700')}>{value}</span>;
}

export function PageHeader({ eyebrow, title, actions }: { eyebrow?: string; title: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold">{eyebrow}</p>}
        <h1 className="font-serif text-3xl font-medium sm:text-4xl">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
