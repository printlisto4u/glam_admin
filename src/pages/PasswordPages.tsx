import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { api, errorMessage } from '@/lib/api';
import { Button, Field } from '@/components/ui/Form';

export const passwordSchema = z
  .string()
  .min(8, 'At least 8 characters')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/\d/, 'Add a number');

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-md border border-hairline bg-warm-white p-7 shadow-warm-md sm:p-10">
        <p className="text-center text-xs font-medium uppercase tracking-[0.25em] text-gold">Admin Panel</p>
        <h1 className="mt-1 text-center font-serif text-3xl font-medium">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ identifier: string }>({
    resolver: zodResolver(z.object({ identifier: z.string().trim().min(3, 'Enter your email or phone number') })),
  });

  const onSubmit = async (v: { identifier: string }) => {
    try {
      await api.post('/auth/forgot-password', v);
      setSent(true);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <Shell title="Forgot password">
      {sent ? (
        <div className="mt-6 space-y-4 text-center text-sm text-muted">
          <p>If an account exists for that email or phone, a reset link has been sent. It is valid for 30 minutes.</p>
          <Link to="/login" className="text-gold-dark underline">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
          <Field label="Email or phone" error={errors.identifier?.message} {...register('identifier')} />
          <Button type="submit" full loading={isSubmitting}>Send reset link</Button>
          <p className="text-center text-sm"><Link to="/login" className="text-gold-dark hover:underline">Back to sign in</Link></p>
        </form>
      )}
    </Shell>
  );
}

const resetSchema = z.object({ newPassword: passwordSchema, confirm: z.string() }).refine((d) => d.newPassword === d.confirm, {
  message: 'Passwords do not match',
  path: ['confirm'],
});

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async (v: z.infer<typeof resetSchema>) => {
    try {
      await api.post('/auth/reset-password', { token, newPassword: v.newPassword });
      toast.success('Password updated. Please sign in.');
      navigate('/login', { replace: true });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <Shell title="Reset password">
      {!token ? (
        <p className="mt-6 text-center text-sm text-muted">This reset link is invalid. <Link to="/forgot-password" className="text-gold-dark underline">Request a new one</Link>.</p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
          <Field label="New password" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
          <Field label="Confirm password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
          <Button type="submit" full loading={isSubmitting}>Update password</Button>
        </form>
      )}
    </Shell>
  );
}
