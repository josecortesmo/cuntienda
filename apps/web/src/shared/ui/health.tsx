import { useEffect, useState, type ReactElement } from 'react';
import { healthApi } from '../api/healthApi';
import type { Health } from '../types';

/** Indicador opcional de conectividad para pantallas que lo necesiten. */
export function HealthBadge(): ReactElement {
  const [health, setHealth] = useState<Health | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function load(): Promise<void> {
      try {
        const result = await healthApi();
        if (active) {
          setHealth(result);
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      }
    }

    void load();
    const id = window.setInterval(() => void load(), 30_000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  const ok = health?.db === 'up' && !failed;
  const label = failed
    ? 'API sin respuesta'
    : health
      ? ok
        ? 'API y BD conectadas'
        : 'Base de datos sin conexión'
      : 'Comprobando…';

  return (
    <span className={`health ${ok ? 'is-ok' : 'is-bad'}`}>
      <span className="dot" aria-hidden="true" />
      {label}
    </span>
  );
}
