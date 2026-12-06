import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
  footer?: ReactNode;
}

/** Centered dialog on tablet/desktop, bottom sheet on mobile. Locks page scroll while open. */
export function Modal({ open, onClose, title, children, wide, footer }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-espresso/45 backdrop-blur-sm" onClick={onClose} />
      <div
        className={clsx(
          'relative z-10 flex max-h-[92dvh] w-full flex-col border border-gold/50 bg-ivory shadow-warm-md',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'
        )}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
          <h2 className="font-serif text-2xl font-medium">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="inline-flex h-11 w-11 items-center justify-center border border-hairline hover:border-gold">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        {footer && <div className="border-t border-hairline bg-warm-white px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}
