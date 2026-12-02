import { useEffect, useState, type ReactElement } from 'react';

type HealthResponse = {
  status: 'ok' | 'degraded';
  api: 'up';
  db: 'up' | 'down';
  timestamp: string;
};

type State =
  | { kind: 'loading' }
  | { kind: 'ready'; health: HealthResponse }
  | { kind: 'error'; message: string };

export default function App(): ReactElement {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    async function load(): Promise<void> {
      try {
        const response = await fetch('/api/health', { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`API respondio ${response.status}`);
        }
        const health = (await response.json()) as HealthResponse;
        setState({ kind: 'ready', health });
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setState({ kind: 'error', message: (error as Error).message });
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  return (
    <main className="shell">
      <header>
        <h1>Cuntienda</h1>
        <p className="lede">Base del monorepo: API NestJS, PostgreSQL y cliente web.</p>
      </header>

      <section aria-labelledby="estado-title">
        <h2 id="estado-title">Estado del entorno</h2>
        <ul className="status" aria-live="polite">
          {state.kind === 'loading' && <li data-state="pending">Comprobando servicios…</li>}
          {state.kind === 'error' && (
            <li data-state="down">
              API sin respuesta <span className="detail">{state.message}</span>
            </li>
          )}
          {state.kind === 'ready' && (
            <>
              <li data-state={state.health.api === 'up' ? 'up' : 'down'}>
                API {state.health.api === 'up' ? 'operativa' : 'caida'}
              </li>
              <li data-state={state.health.db === 'up' ? 'up' : 'down'}>
                Base de datos {state.health.db === 'up' ? 'conectada' : 'sin conexion'}
              </li>
            </>
          )}
        </ul>
        <p className="hint">
          Endpoint: <code>/api/health</code>
        </p>
      </section>

      <footer>
        <p>
          Siguiente paso: definir los modulos de productos, ventas y usuarios en{' '}
          <code>documentation/functional-requirements.md</code>.
        </p>
      </footer>
    </main>
  );
}
