import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { fmtDate, inr } from '@/lib/format';
import { useDebounce } from '@/lib/useDebounce';
import type { KindConfig } from '@/lib/kinds';
import { Button } from '@/components/ui/Form';
import { DataTable, PageHeader, Pager, StatusBadge, type Col } from '@/components/ui/DataTable';
import { inputCls } from '@/components/ui/Inputs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

export default function DocList({ cfg }: { cfg: KindConfig }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounce(q);
  const isBill = cfg.kind === 'bill';

  const list = useQuery({
    queryKey: [cfg.path, dq, status, from, to, page],
    queryFn: async () => {
      const params: Any = { page, limit: 20 };
      if (dq) params.q = dq;
      if (status) params.status = status;
      if (from) params.from = from;
      if (to) params.to = to;
      const r = await api.get<Any>(`/${cfg.path}`, { params });
      return { rows: r.data.data as Any[], meta: r.data.meta };
    },
    placeholderData: keepPreviousData,
  });

  const columns: Col<Any>[] = [
    { key: 'number', label: 'Number', render: (d) => <span className="font-medium">{d.number}</span>, hideOnMobile: true },
    { key: 'party', label: cfg.partyLabel, render: (d) => d.party?.name || '-' },
    { key: 'date', label: 'Date', render: (d) => fmtDate(d.date) },
    { key: 'total', label: 'Total', align: 'right', render: (d) => <strong>{inr(d.totals?.grandTotal)}</strong> },
    ...(isBill
      ? [{ key: 'pay', label: 'Payment', render: (d: Any) => <StatusBadge value={d.paymentStatus} /> } as Col<Any>]
      : []),
    { key: 'status', label: 'Status', render: (d) => <StatusBadge value={d.status} /> },
    { key: 'wa', label: 'Shared', render: (d) => (d.shared?.sharedAt ? fmtDate(d.shared.sharedAt) : '-'), hideOnMobile: true },
  ];

  const meta = list.data?.meta;
  return (
    <div>
      <PageHeader
        eyebrow={cfg.eyebrow}
        title={cfg.title}
        actions={<Button onClick={() => navigate(`/${cfg.path}/new`)}><Plus className="h-4 w-4" /> New {cfg.single.toLowerCase()}</Button>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_170px_160px_160px]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-dark" />
          <input className={`${inputCls} pl-9`} placeholder={`Search number, ${cfg.partyLabel.toLowerCase()} or subject`} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <select className={inputCls} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="">All statuses</option>
          {cfg.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input className={inputCls} type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} aria-label="From date" />
        <input className={inputCls} type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} aria-label="To date" />
      </div>

      {meta && (
        <p className="mb-3 text-sm text-muted">
          {meta.total} {cfg.title.toLowerCase()} &middot; Total value <strong className="text-espresso">{inr(meta.sum)}</strong>
          {isBill && <> &middot; Received <strong className="text-espresso">{inr(meta.paid)}</strong> &middot; Outstanding <strong className="text-red-700">{inr(meta.sum - meta.paid)}</strong></>}
        </p>
      )}

      <DataTable
        rows={list.data?.rows || []}
        columns={columns}
        rowKey={(d) => d._id}
        loading={list.isLoading}
        onRowClick={(d) => navigate(`/${cfg.path}/${d._id}`)}
        mobileTitle={(d) => d.number}
        empty={`No ${cfg.title.toLowerCase()} yet. Create your first one.`}
      />
      <Pager meta={meta} onPage={setPage} />
    </div>
  );
}
