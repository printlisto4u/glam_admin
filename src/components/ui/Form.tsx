import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';
import { Spinner } from './Loader';

type Variant = 'gold' | 'outline' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  full?: boolean;
}

const variants: Record<Variant, string> = {
  gold: 'bg-gold-gradient text-espresso border border-gold/60 shadow-warm-sm hover:brightness-105',
  outline: 'border border-gold text-espresso bg-transparent hover:bg-gold/10',
  ghost: 'text-espresso hover:bg-champagne border border-transparent',
  danger: 'border border-red-300 bg-red-50 text-red-800 hover:bg-red-100',
};

export function Button({ variant = 'gold', loading, full, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] px-5 text-xs font-medium uppercase tracking-[0.18em] transition disabled:pointer-events-none disabled:opacity-60',
        variants[variant],
        full && 'w-full',
        className
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, error, hint, id, className, ...rest },
  ref
) {
  const fieldId = id || rest.name;
  return (
    <div>
      <label htmlFor={fieldId} className="mb-1.5 block text-xs font-medium uppercase tracking-[0.16em] text-espresso">
        {label}
      </label>
      <input
        ref={ref}
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={clsx(
          'min-h-[46px] w-full border bg-warm-white px-4 text-sm text-espresso placeholder:text-muted/60 focus:border-gold focus:outline-none',
          error ? 'border-red-500' : 'border-hairline',
          className
        )}
        {...rest}
      />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
});
