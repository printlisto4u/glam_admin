import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import {
  BarChart3,
  CalendarCheck,
  CalendarOff,
  FileText,
  Globe,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  ShoppingBag,
  Truck,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/employees', label: 'Employees', icon: UsersRound },
  { to: '/leave', label: 'Leave', icon: CalendarOff },
  { to: '/products', label: 'Products', icon: ShoppingBag },
  { to: '/quotations', label: 'Quotations', icon: FileText },
  { to: '/purchase-orders', label: 'Purchase Orders', icon: Truck },
  { to: '/bills', label: 'Bills', icon: Receipt },
  { to: '/parties', label: 'Customers & Suppliers', icon: Users },
  { to: '/enquiries', label: 'Enquiries', icon: MessageSquareText },
  { to: '/website', label: 'Website', icon: Globe },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/audit-log', label: 'Audit Log', icon: History },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  useEffect(() => setDrawer(false), [location.pathname]);

  // Lock page scroll behind the mobile drawer
  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawer]);

  const showLabels = (cls: string) => (collapsed ? 'hidden' : cls);

  return (
    <div className="min-h-screen bg-ivory text-espresso">
      {drawer && <div className="fixed inset-0 z-30 bg-espresso/40 backdrop-blur-sm md:hidden" onClick={() => setDrawer(false)} aria-hidden="true" />}

      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-hairline bg-warm-white transition-all duration-300',
          'w-72 md:w-[72px]',
          collapsed ? 'lg:w-[72px]' : 'lg:w-64',
          drawer ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
        aria-label="Sidebar"
      >
        <div className="flex h-16 items-center justify-between border-b border-hairline px-4">
          <Link to="/" className="flex items-center" aria-label="Glam Sugga Enterprises home">
            <img src="/logo.png" alt="Glam Sugga Enterprises" className={clsx('h-9 w-auto md:hidden', collapsed ? 'lg:hidden' : 'lg:block')} />
            <span className={clsx('hidden h-9 w-9 shrink-0 items-center justify-center border border-gold bg-ivory font-serif text-sm font-semibold text-red-700 md:flex', collapsed ? 'lg:flex' : 'lg:hidden')}>GS</span>
          </Link>
          <button className="inline-flex h-11 w-11 items-center justify-center md:hidden" onClick={() => setDrawer(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto overscroll-contain p-2" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              className={({ isActive }) =>
                clsx(
                  'flex min-h-[44px] items-center gap-3 border-l-2 px-3 text-sm transition-colors',
                  isActive ? 'border-gold bg-champagne font-medium text-espresso' : 'border-transparent text-muted hover:bg-champagne/60 hover:text-espresso'
                )
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0 text-gold-dark" aria-hidden="true" />
              <span className={clsx('md:hidden', showLabels('lg:inline'))}>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-hairline p-2 lg:block">
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="flex min-h-[44px] w-full items-center gap-3 px-3 text-sm text-muted hover:bg-champagne/60"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
            <span className={collapsed ? 'hidden' : ''}>Collapse</span>
          </button>
        </div>
      </aside>

      <div className={clsx('transition-all duration-300 md:pl-[72px]', collapsed ? 'lg:pl-[72px]' : 'lg:pl-64')}>
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-hairline bg-ivory/90 px-4 backdrop-blur-md sm:px-6">
          <button className="inline-flex h-11 w-11 items-center justify-center border border-hairline md:hidden" onClick={() => setDrawer(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <p className="hidden font-serif text-xl font-medium md:block">Glam Sugga Enterprises</p>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-medium">{user?.name}</p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark">{user?.role}</p>
            </div>
            <Link to="/change-password" className="inline-flex h-11 w-11 items-center justify-center border border-hairline hover:border-gold" title="Change password" aria-label="Change password">
              <KeyRound className="h-4 w-4" />
            </Link>
            <button onClick={() => logout()} className="inline-flex h-11 w-11 items-center justify-center border border-hairline hover:border-gold" title="Sign out" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

