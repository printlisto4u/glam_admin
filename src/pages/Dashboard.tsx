import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { api, type ApiEnvelope } from '@/lib/api';
import { useAuth } from '@/auth/AuthContext';
import { Spinner } from '@/components/ui/Loader';

interface Health { status: string; db: string; uptime: number }

export default function DashboardPage() {
  const { user } = useAuth();
  const health = useQuery({
    queryKey: ['health'],
    queryFn: async () => (await api.get<ApiEnvelope<Health>>('/health')).data.data,
    refetchInterval: 30000,
  });

  const modules = [
    'Employees', 'Attendance', 'Leave', 'Products & Cloudinary', 'Customers & Suppliers',
    'Quotation / PO / Bill + PDF', 'Dashboard analytics', 'Website CMS', 'Enquiries', 'Settings',
  ];

  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-[0.25em] text-gold">Overview</p>
      <h1 className="mt-1 font-serif text-3xl font-medium sm:text-4xl">Welcome, {user?.name?.split(' ')[0]}</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="border border-hairline bg-warm-white p-5 shadow-warm-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-muted">API status</p>
          {health.isLoading ? <Spinner className="mt-3" /> : health.isError ? (
            <p className="mt-2 flex items-center gap-2 text-red-700"><CircleAlert className="h-4 w-4" /> Unreachable</p>
          ) : (
            <p className="mt-2 flex items-center gap-2 font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> {health.data?.status} &middot; DB {health.data?.db}
            </p>
          )}
        </div>
        <div className="border border-hairline bg-warm-white p-5 shadow-warm-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-muted">Signed in as</p>
          <p className="mt-2 font-medium">{user?.email}</p>
          <p className="text-xs uppercase tracking-[0.18em] text-gold-dark">{user?.role}</p>
        </div>
        <div className="border border-hairline bg-warm-white p-5 shadow-warm-sm">
          <p className="text-xs uppercase tracking-[0.2em] text-muted">Security</p>
          <Link to="/change-password" className="mt-2 inline-block text-gold-dark underline underline-offset-4">Change your password</Link>
        </div>
      </div>

      <div className="mt-8 border border-hairline bg-champagne/40 p-5 sm:p-6">
        <h2 className="font-serif text-2xl font-medium">Modules coming next</h2>
        <p className="mt-1 text-sm text-muted">Each is built backend-first, then wired into this panel.</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((m) => (
            <li key={m} className="border border-hairline bg-warm-white px-4 py-3 text-sm">{m}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
