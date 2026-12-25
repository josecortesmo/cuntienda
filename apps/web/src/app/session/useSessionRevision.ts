import { useEffect, useState } from 'react';
import { sessionChanged } from '../../shared/session';

/** Revalida la interfaz cuando la identidad cambia en otra pestaña o al volver a ella. */
export function useSessionRevision(): number {
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    function synchronize(): void {
      if (sessionChanged()) setRevision((value) => value + 1);
    }

    window.addEventListener('storage', synchronize);
    window.addEventListener('focus', synchronize);
    window.addEventListener('pageshow', synchronize);
    document.addEventListener('visibilitychange', synchronize);
    const timer = window.setInterval(synchronize, 30_000);

    return () => {
      window.removeEventListener('storage', synchronize);
      window.removeEventListener('focus', synchronize);
      window.removeEventListener('pageshow', synchronize);
      document.removeEventListener('visibilitychange', synchronize);
      window.clearInterval(timer);
    };
  }, []);

  return revision;
}
