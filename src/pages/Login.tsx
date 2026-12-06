import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/auth/AuthContext';
import { errorMessage } from '@/lib/api';
import { Button, Field } from '@/components/ui/Form';

const schema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or phone number'),
  password: z.string().min(1, 'Password is required'),
});
type Values = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [show, setShow] = useState(false);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: Values) => {
    setServerError('');
    try {
      await login(v.identifier, v.password);
      toast.success('Welcome back');
      navigate((location.state as { from?: string } | null)?.from || '/', { replace: true });
    } catch (e) {
      setServerError(errorMessage(e, 'Sign in failed'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <div className="w-full max-w-md border border-hairline bg-warm-white p-7 shadow-warm-md sm:p-10">
        <div className="text-center">
          <img src="/logo.png" alt="Glam Sugga Enterprises" className="mx-auto h-14 w-auto" />
          <p className="mt-4 text-xs font-medium uppercase tracking-[0.25em] text-gold">Admin Panel</p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-espresso">Sign in</h1>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
          {serverError && (
            <div role="alert" className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
              {serverError}
            </div>
          )}
          <Field label="Email or phone" autoComplete="username" placeholder="admin@glamsugga.com" error={errors.identifier?.message} {...register('identifier')} />
          <div className="relative">
            <Field label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" error={errors.password?.message} {...register('password')} />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-1 top-[26px] inline-flex h-11 w-11 items-center justify-center text-muted"
              aria-label={show ? 'Hide password' : 'Show password'}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <Button type="submit" full loading={isSubmitting}>
            Sign in
          </Button>
          <p className="text-center text-sm">
            <Link to="/forgot-password" className="text-gold-dark underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
