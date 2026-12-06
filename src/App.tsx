import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { GuestOnly, RequireAuth } from '@/auth/guards';
import { AdminLayout } from '@/components/layout/AdminLayout';
import LoginPage from '@/pages/Login';
import { ForgotPasswordPage, ResetPasswordPage } from '@/pages/PasswordPages';
import DashboardPage from '@/pages/Dashboard';
import ChangePasswordPage from '@/pages/ChangePassword';
import ComingSoonPage from '@/pages/ComingSoon';
import ProductsPage from '@/pages/Products';
import PartiesPage from '@/pages/Parties';
import SettingsPage from '@/pages/Settings';
import DocList from '@/pages/docs/DocList';
import DocEditor from '@/pages/docs/DocEditor';
import DocView from '@/pages/docs/DocView';
import QuotationEditor from '@/pages/docs/QuotationEditor';
import { KINDS } from '@/lib/kinds';

const FUTURE = ['attendance', 'employees', 'leave', 'enquiries', 'website', 'reports', 'audit-log'];

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="change-password" element={<ChangePasswordPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="parties" element={<PartiesPage />} />
            <Route path="settings" element={<SettingsPage />} />
            {Object.values(KINDS).map((cfg) => (
              <Route key={cfg.path} path={cfg.path}>
                <Route index element={<DocList cfg={cfg} />} />
                <Route path="new" element={cfg.kind === 'quotation' ? <QuotationEditor /> : <DocEditor cfg={cfg} />} />
                <Route path=":id" element={<DocView cfg={cfg} />} />
                <Route path=":id/edit" element={cfg.kind === 'quotation' ? <QuotationEditor /> : <DocEditor cfg={cfg} />} />
              </Route>
            ))}
            {FUTURE.map((p) => (
              <Route key={p} path={p} element={<ComingSoonPage />} />
            ))}
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
