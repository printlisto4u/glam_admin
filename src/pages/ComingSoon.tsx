import { useLocation } from 'react-router-dom';
import { Hammer } from 'lucide-react';

export default function ComingSoonPage() {
  const { pathname } = useLocation();
  const name = pathname.replace('/', '').replace(/-/g, ' ') || 'This section';
  return (
    <div className="mx-auto mt-10 max-w-lg border border-hairline bg-warm-white p-10 text-center shadow-warm-sm">
      <Hammer className="mx-auto h-8 w-8 text-gold" aria-hidden="true" />
      <h1 className="mt-4 font-serif text-3xl font-medium capitalize">{name}</h1>
      <p className="mt-2 text-sm text-muted">This module is built in an upcoming step. Its backend API comes first.</p>
    </div>
  );
}
