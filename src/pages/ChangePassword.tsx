import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { api, errorMessage, setAccessToken } from '@/lib/api';
import { Button, Field } from '@/components/ui/Form';
import { passwordSchema } from './PasswordPages';

const schema = z
  .object({ currentPassword: z.string().min(1, 'Required'), newPassword: passwordSchema, confirm: z.string() })
  .refine((d) => d.newPassword === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });
type Values = z.infer<typeof schema>;

export default function ChangePasswordPage() {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: Values) => {
    try {
      const { data } = await api.post('/auth/change-password', { currentPassword: v.currentPassword, newPassword: v.newPassword });
      if (data?.data?.accessToken) setAccessToken(data.data.accessToken);
      toast.success('Password changed. Other devices were signed out.');
      reset();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-serif text-3xl font-medium">Change password</h1>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5 border border-hairline bg-warm-white p-6 shadow-warm-sm sm:p-8">
        <Field label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
        <Field label="New password" type="password" autoComplete="new-password" hint="8+ characters with upper, lower case and a number" error={errors.newPassword?.message} {...register('newPassword')} />
        <Field label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
        <Button type="submit" loading={isSubmitting}>Update password</Button>
      </form>
    </div>
  );
}
