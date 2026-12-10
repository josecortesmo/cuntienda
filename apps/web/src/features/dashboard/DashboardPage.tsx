import { useEffect, useState, type ReactElement } from 'react';
import { ApiError, api } from '../../shared/api/client';
import {
  Alert,
  Button,
  Card,
  ChartPanel,
  EmptyState,
  PageHeader,
  Spinner,
  StatCard,
} from '../../shared/ui';
import { formatMoney, formatNumber } from '../../shared/lib';
import type { AuthUser, Indicators, Product } from '../../shared/types';

/**
 * Resumen e indicadores — dueño: Steven.
 * Se mantiene aquí como módulo provisional; no forma parte de la entrega de Elizabeth.
 */

export type AppRoute = 'dashboard' | 'products' | 'sales' | 'users';

export function DashboardPage({
  user,
  onNavigate,
}: {
  user: AuthUser;
  onNavigate: (route: AppRoute) => void;
}): ReactElement {
  const isAdmin = user.role === 'ADMIN';
  const [indicators, setIndicators] = useState<Indicators | null>(null);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [productCount, setProductCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const [low, all] = await Promise.all([
          api.products.list({ lowStock: true, limit: 5 }),
          api.products.list({ limit: 1 }),
        ]);
        if (!active) return;
        setLowStock(low.data);
        setProductCount(all.meta.total);
        if (isAdmin) {
          const stats = await api.sales.indicators({ groupBy: 'day', topLimit: 5 });
          if (active) setIndicators(stats);
        }
      } catch (err) {
        if (active) setError(err instanceof ApiError ? err.message : 'No se pudieron cargar los datos');
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const series = (indicators?.series ?? []).slice(-14).map((point) => ({
    label: point.date.slice(5),
    value: Number(point.amount),
  }));

  return (
    <div className="page">
      <PageHeader
        eyebrow="Resumen"
        title={`Hola, ${user.fullName.split(' ')[0]}`}
        description={isAdmin ? 'Estado general de la tienda en los últimos 30 días.' : 'Accesos rápidos para operar el mostrador.'}
        actions={<Button onClick={() => onNavigate('sales')}>Nueva venta</Button>}
      />

      {error && <Alert tone="error">{error}</Alert>}

      <section className="kpis" aria-label="Indicadores">
        {isAdmin && (
          <>
            <StatCard label="Ventas (30 días)" value={indicators ? formatMoney(indicators.totalAmount) : '—'} />
            <StatCard label="Tickets" value={indicators ? formatNumber(indicators.salesCount) : '—'} />
            <StatCard label="Ticket promedio" value={indicators ? formatMoney(indicators.averageTicket) : '—'} />
          </>
        )}
        <StatCard label="Productos" value={productCount === null ? '—' : formatNumber(productCount)} />
        <StatCard label="Stock bajo" value={formatNumber(lowStock.length)} tone="warn" />
      </section>

      <div className="grid-2">
        <Card title="Ventas por día" actions={<span className="muted small">Últimos 14 puntos</span>}>
          {loading && !indicators ? (
            <p className="muted"><Spinner /> Cargando…</p>
          ) : !isAdmin ? (
            <EmptyState title="Disponible para administradores" description="Los indicadores se muestran con rol ADMIN." />
          ) : (
            <ChartPanel title="Ventas por día" points={series} />
          )}
        </Card>

        <Card
          title="Stock bajo"
          actions={<button type="button" className="link-btn" onClick={() => onNavigate('products')}>Ver productos</button>}
        >
          {loading ? (
            <p className="muted"><Spinner /> Cargando…</p>
          ) : lowStock.length === 0 ? (
            <EmptyState title="Todo en orden" description="Ningún producto está por debajo del mínimo." />
          ) : (
            <ul className="list">
              {lowStock.map((product) => (
                <li className="list-row" key={product.id}>
                  <div>
                    <p className="list-title">{product.name}</p>
                    <p className="muted small">{product.sku}</p>
                  </div>
                  <span className="badge badge-warn">{product.stock} / {product.minStock}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {isAdmin && indicators && indicators.topProducts.length > 0 && (
        <Card title="Productos más vendidos" actions={<span className="muted small">Por monto</span>}>
          <ul className="list">
            {indicators.topProducts.map((item, index) => (
              <li className="list-row" key={item.productId}>
                <div className="row-inline">
                  <span className="rank">{index + 1}</span>
                  <div>
                    <p className="list-title">{item.name}</p>
                    <p className="muted small">{item.quantity} unidades</p>
                  </div>
                </div>
                <strong>{formatMoney(item.amount)}</strong>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {isAdmin && (
        <section className="quick-actions" aria-label="Accesos rápidos">
          <button type="button" className="tile" onClick={() => onNavigate('products')}>
            <span className="tile-title">Productos</span>
            <span className="muted small">Crear, editar y controlar stock</span>
          </button>
          <button type="button" className="tile" onClick={() => onNavigate('sales')}>
            <span className="tile-title">Ventas</span>
            <span className="muted small">Historial e indicadores</span>
          </button>
          <button type="button" className="tile" onClick={() => onNavigate('users')}>
            <span className="tile-title">Usuarios</span>
            <span className="muted small">Cuentas y roles</span>
          </button>
        </section>
      )}
    </div>
  );
}
