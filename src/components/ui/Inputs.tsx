import { forwardRef, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import clsx from 'clsx';

const base = 'w-full border bg-warm-white px-3 text-sm text-espresso placeholder:text-muted/60 focus:border-gold focus:outline-none';

interface LabelProps {
  label: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & LabelProps>(function Select(
  { label, error, className, children, ...rest },
  ref
) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.16em]">{label}</span>
      <select ref={ref} className={clsx(base, 'min-h-[46px]', error ? 'border-red-500' : 'border-hairline', className)} {...rest}>
        {children}
      </select>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
});

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & LabelProps>(function TextArea(
  { label, error, className, ...rest },
  ref
) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.16em]">{label}</span>
      <textarea ref={ref} rows={3} className={clsx(base, 'py-2.5', error ? 'border-red-500' : 'border-hairline', className)} {...rest} />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
});

/** Plain labelled input for controlled (non react-hook-form) usage. */
export function TextField({ label, error, className, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & LabelProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.16em]">{label}</span>
      <input className={clsx(base, 'min-h-[46px]', error ? 'border-red-500' : 'border-hairline', className)} {...rest} />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export const inputCls = clsx(base, 'min-h-[44px] border-hairline');
