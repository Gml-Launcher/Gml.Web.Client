import { ReactNode } from 'react';
import { useLocation } from 'react-router';

export function ClientTransition({ children }: { children: ReactNode }) {
  const pathname = useLocation().pathname;

  return (
    <div className="relative overflow-hidden">
      <div key={pathname} className="page-transition">
        {children}
      </div>
    </div>
  );
}
