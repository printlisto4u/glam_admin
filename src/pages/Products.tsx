import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Pencil, Plus, Search, Tags, Trash2 } from 'lucide-react';
import { api, errorMessage, type ApiEnvelope } from '@/lib/api';
import { inr, toPaise, toRupeeStr } from '@/lib/format';
import { useDebounce } from '@/lib/useDebounce';
import { Button } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { DataTable, PageHeader, Pager, StatusBadge, type Col } from '@/components/ui/DataTable';
import { inputCls, Select, TextArea, TextField } from '@/components/ui/Inputs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

interface Category { _id: string; name: string; productCount?: number; isActive: boolean }

const emptyForm = {
  name: '', sku: '', category: '', brand: '', unit: 'Nos', hsn: '', gstPercent: '18', price: '', mrp: '',
  stock: '0', lowStockThreshold: '3', description: '', isActive: true, showOnWebsite: true,
};

function ProductForm({ product, categories, onDone }: { product?: Any; categories: Category[]; onDone: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState(
    product
      ? {
          ...emptyForm, name: product.name, sku: product.sku || '', category: product.category?._id || product.category, brand: product.brand || '',
          unit: product.unit || 'Nos', hsn: product.hsn || '', gstPercent: String(product.gstPercent ?? 18), price: toRupeeStr(product.price),
          mrp: toRupeeStr(product.mrp), stock: String(product.stock ?? 0), lowStockThreshold: String(product.lowStockThreshold ?? 3),
          description: product.description || '', isActive: product.isActive, showOnWebsite: product.showOnWebsite !== false,
        }
      : { ...emptyForm, category: categories[0]?._id || '' }
  );
  const set = (k: string, v: Any) => setF((s) => ({ ...s, [k]: v }));

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        name: f.name, sku: f.sku, category: f.category, brand: f.brand, unit: f.unit, hsn: f.hsn,
        gstPercent: Number(f.gstPercent), price: toPaise(f.price), mrp: f.mrp ? toPaise(f.mrp) : undefined,
        stock: Number(f.stock), lowStockThreshold: Number(f.lowStockThreshold), description: f.description,
        isActive: f.isActive, showOnWebsite: f.showOnWebsite,
      };
      return product ? api.put(`/products/${product._id}`, body) : api.post('/products', body);
    },
    onSuccess: () => {
      toast.success(product ? 'Product updated' : 'Product added');
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['categories'] });
      onDone();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4">
      <TextField label="Product name *" value={f.name} onChange={(e) => set('name', e.target.value)} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Category *" value={f.category} onChange={(e) => set('category', e.target.value)} required>
          <option value="" disabled>Select category</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </Select>
        <TextField label="SKU / Model no." value={f.sku} onChange={(e) => set('sku', e.target.value)} />
        <TextField label="Brand" value={f.brand} onChange={(e) => set('brand', e.target.value)} />
        <TextField label="Unit" value={f.unit} onChange={(e) => set('unit', e.target.value)} placeholder="Nos, pcs, mtr" />
        <TextField label="Price (₹) *" inputMode="decimal" value={f.price} onChange={(e) => set('price', e.target.value)} required />
        <TextField label="MRP (₹)" inputMode="decimal" value={f.mrp} onChange={(e) => set('mrp', e.target.value)} />
        <TextField label="HSN / SAC" value={f.hsn} onChange={(e) => set('hsn', e.target.value)} />
        <TextField label="GST %" inputMode="decimal" value={f.gstPercent} onChange={(e) => set('gstPercent', e.target.value)} />
        <TextField label="Stock quantity" inputMode="decimal" value={f.stock} onChange={(e) => set('stock', e.target.value)} />
        <TextField label="Low-stock alert at" inputMode="decimal" value={f.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value)} />
      </div>
      <TextArea label="Description" value={f.description} onChange={(e) => set('description', e.target.value)} />
      <div className="flex flex-wrap gap-5 text-sm">
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={f.isActive} onChange={(e) => set('isActive', e.target.checked)} /> Active</label>
        <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={f.showOnWebsite} onChange={(e) => set('showOnWebsite', e.target.checked)} /> Show on website</label>
      </div>
      <Button type="submit" loading={save.isPending} full>{product ? 'Save changes' : 'Add product'}</Button>
    </form>
  );
}

function CategoryManager({ categories }: { categories: Category[] }) {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const refresh = () => qc.invalidateQueries({ queryKey: ['categories'] });
  const add = useMutation({
    mutationFn: () => api.post('/categories', { name }),
    onSuccess: () => { setName(''); refresh(); toast.success('Category added'); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/categories/${id}`),
    onSuccess: () => { refresh(); toast.success('Category deleted'); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim().length > 1) add.mutate(); }} className="flex gap-2">
        <input className={inputCls} placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" loading={add.isPending}>Add</Button>
      </form>
      <ul className="mt-4 divide-y divide-hairline/60 border border-hairline bg-warm-white">
        {categories.map((c) => (
          <li key={c._id} className="flex items-center justify-between px-4 py-2 text-sm">
            <span>{c.name} <span className="text-muted">({c.productCount || 0})</span></span>
            <button aria-label={`Delete ${c.name}`} onClick={() => confirm(`Delete category "${c.name}"?`) && del.mutate(c._id)} className="inline-flex h-11 w-11 items-center justify-center text-red-700">
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProductsPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [lowStock, setLowStock] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Any | null | 'new'>(null);
  const [catsOpen, setCatsOpen] = useState(false);
  const dq = useDebounce(q);

  const cats = useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get<ApiEnvelope<Category[]>>('/categories')).data.data });
  const list = useQuery({
    queryKey: ['products', dq, category, lowStock, page],
    queryFn: async () => {
      const params: Any = { page, limit: 20 };
      if (dq) params.q = dq;
      if (category) params.category = category;
      if (lowStock) params.lowStock = 'true';
      const r = await api.get<ApiEnvelope<Any[]> & { meta: Any }>('/products', { params });
      return { rows: r.data.data, meta: (r.data as Any).meta };
    },
    placeholderData: keepPreviousData,
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => { toast.success('Product deleted'); qc.invalidateQueries({ queryKey: ['products'] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const columns: Col<Any>[] = [
    { key: 'name', label: 'Product', render: (p) => (<div><p className="font-medium">{p.name}</p><p className="text-xs text-muted">{p.sku || '-'}{p.brand ? ` · ${p.brand}` : ''}</p></div>), hideOnMobile: true },
    { key: 'cat', label: 'Category', render: (p) => p.category?.name || '-' },
    { key: 'price', label: 'Price', align: 'right', render: (p) => inr(p.price) },
    { key: 'gst', label: 'GST', align: 'right', render: (p) => `${p.gstPercent}%`, hideOnMobile: true },
    { key: 'stock', label: 'Stock', align: 'right', render: (p) => (<span className={p.stock <= p.lowStockThreshold ? 'font-medium text-red-700' : ''}>{p.stock} {p.unit}</span>) },
    { key: 'active', label: 'Status', render: (p) => <StatusBadge value={p.isActive ? 'paid' : 'cancelled'} />, hideOnMobile: true },
    {
      key: 'actions', label: '', align: 'right',
      render: (p) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <button aria-label="Edit" onClick={() => setEditing(p)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline hover:border-gold"><Pencil className="h-4 w-4" /></button>
          <button aria-label="Delete" onClick={() => confirm(`Delete "${p.name}"?`) && del.mutate(p._id)} className="inline-flex h-11 w-11 items-center justify-center border border-hairline text-red-700 hover:border-red-300"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue"
        title="Products"
        actions={<>
          <Button variant="outline" onClick={() => setCatsOpen(true)}><Tags className="h-4 w-4" /> Categories</Button>
          <Button onClick={() => setEditing('new')} disabled={!cats.data?.length}><Plus className="h-4 w-4" /> Add product</Button>
        </>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-dark" />
          <input className={`${inputCls} pl-9`} placeholder="Search name, SKU or brand" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        <select className={inputCls} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Filter by category">
          <option value="">All categories</option>
          {cats.data?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" checked={lowStock} onChange={(e) => { setLowStock(e.target.checked); setPage(1); }} /> Low stock only</label>
      </div>

      <DataTable rows={list.data?.rows || []} columns={columns} rowKey={(p) => p._id} loading={list.isLoading} onRowClick={(p) => setEditing(p)} mobileTitle={(p) => p.name} empty="No products found." />
      <Pager meta={list.data?.meta} onPage={setPage} />

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add product' : 'Edit product'} wide>
        {editing !== null && <ProductForm key={editing === 'new' ? 'new' : editing._id} product={editing === 'new' ? undefined : editing} categories={cats.data || []} onDone={() => setEditing(null)} />}
      </Modal>
      <Modal open={catsOpen} onClose={() => setCatsOpen(false)} title="Categories">
        <CategoryManager categories={cats.data || []} />
      </Modal>
    </div>
  );
}
