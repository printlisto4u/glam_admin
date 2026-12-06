import { Loader2 } from 'lucide-react';

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return <Loader2 className={`animate-spin text-gold ${className}`} aria-hidden="true" />;
}

export function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory" role="status" aria-label="Loading">
      <Spinner className="h-8 w-8" />
    </div>
  );
}
