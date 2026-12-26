import { useEffect, useState, type ReactElement } from 'react';
import { ApiError } from '../../../shared/api/http';
import { productsApi } from '../../products/api';
import { salesApi } from '../../sales/api';
import {
  Alert,
  Button,
  Card,
  ChartPanel,
  EmptyState,
  FilterBar,
  PageHeader,
  Spinner,
  StatCard,
} from '../../../shared/ui';
import { formatCents, formatMoney, formatNumber, toCents } from '../../../shared/utils';
import { paymentMethodLabel } from '../../sales';
import type { AuthUser, Indicators, Product } from '../../../shared/types';

/**
 * Resumen e indicadores — dueño: Steven.
 * Se mantiene aquí como módulo provisional; no forma parte de la entrega de Elizabeth.
 */

export type AppRoute = 'dashboard' | 'products' | 'sales' | 'users';

type RangePreset = '7' | '30' | '90' | 'custom';

function isoDate(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function today(): string {
  return isoDate(new Date());
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return isoDate(date);
}

export function DashboardPage({
  user,
  onNavigate,
}: {
  user: AuthUser;
  onNavigate: (route: AppRoute) => void;
}): ReactElement {
  const isAdmin = user.role === 'ADMIN';
  const [range, setRange] = useState<RangePreset>('30');
  const [fromDate, setFromDate] = useState(daysAgo(29));
  const [toDate, setToDate] = useState(today());
  const [indicators, setIndicators] = useState<Indicators | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [productCount, setProductCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const from = new Date(`${fromDate}T00:00:00`).toISOString();
        const to = new Date(`${toDate}T23:59:59.999`).toISOString();
        const [list, stats] = await Promise.all([
          productsApi.list({ limit: 100, isActive: true }),
          isAdmin
            ? salesApi.indicators({ from, to, groupBy: 'day', topLimit: 5 })
            : Promise.resolve(null),
        ]);
        if (!active) return;
        setProducts(list.data);
        setProductCount(list.meta.total);
        setIndicators(stats);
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
  }, [isAdmin, fromDate, toDate]);

  function applyPreset(preset: RangePreset): void {
    setRange(preset);
    if (preset === 'custom') return;
    const days = Number(preset);
    setFromDate(daysAgo(days - 1));
    setToDate(today());
  }

  const lowStock = products.filter((product) => product.lowStock);
  const inventoryCents = products.reduce(
    (sum, product) => sum + toCents(product.cost) * product.stock,
    0,
  );
  const series = (indicators?.series ?? []).slice(-14);
  const revenuePoints = series.map((point) => ({
    label: point.date.slice(5),
    value: Number(point.amount),
    hint: `${point.salesCount} venta${point.salesCount === 1 ? '' : 's'}`,
  }));
  const profitPoints = series.map((point) => ({
    label: point.date.slice(5),
    value: Math.max(0, Number(point.profit)),
    hint: `${point.salesCount} venta${point.salesCount === 1 ? '' : 's'}`,
  }));

  return (
    <div className="page">
      <PageHeader
        eyebrow="Resumen"
        title={`Hola, ${user.fullName.split(' ')[0]}`}
        description={
          isAdmin
            ? 'Ventas, costos, ganancias e inventario del periodo seleccionado.'
            : 'Accesos rápidos para operar el mostrador.'
        }
        actions={<Button onClick={() => onNavigate('sales')}>Nueva venta</Button>}
      />

      {isAdmin && (
        <FilterBar>
          <div className="row-inline row-wrap" role="group" aria-label="Rango de fechas">
            <Button size="sm" variant={range === '7' ? 'primary' : 'ghost'} onClick={() => applyPreset('7')}>
              7 días
            </Button>
            <Button size="sm" variant={range === '30' ? 'primary' : 'ghost'} onClick={() => applyPreset('30')}>
              30 días
            </Button>
            <Button size="sm" variant={range === '90' ? 'primary' : 'ghost'} onClick={() => applyPreset('90')}>
              90 días
            </Button>
          </div>
          <label className="filter-date">
            <span>Desde</span>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => {
                setRange('custom');
                setFromDate(event.target.value);
              }}
            />
          </label>
          <label className="filter-date">
            <span>Hasta</span>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => {
                setRange('custom');
                setToDate(event.target.value);
              }}
            />
          </label>
        </FilterBar>
      )}

      {error && <Alert tone="error">{error}</Alert>}

      <section className="kpis" aria-label="Indicadores">
        {isAdmin && indicators && (
          <>
            <StatCard label="Ventas" value={formatMoney(indicators.totalAmount)} />
            <StatCard label="Costo de ventas" value={formatMoney(indicators.costAmount)} />
            <StatCard label="Ganancia bruta" value={formatMoney(indicators.profitAmount)} tone="ok" />
            <StatCard
              label="Margen"
              value={`${indicators.marginPercent.toLocaleString('es-CO', { maximumFractionDigits: 2 })}%`}
              tone="gold"
            />
            <StatCard label="Tickets" value={formatNumber(indicators.salesCount)} />
            <StatCard label="Ticket promedio" value={formatMoney(indicators.averageTicket)} />
          </>
        )}
        <StatCard label="Productos" value={productCount === null ? '—' : formatNumber(productCount)} />
        <StatCard label="Stock bajo" value={formatNumber(lowStock.length)} tone="warn" />
        {isAdmin && <StatCard label="Valor inventario" value={formatCents(inventoryCents)} />}
      </section>

      {isAdmin && (
        <>
          <div className="grid-2">
            <Card title="Ventas por día" actions={<span className="muted small">Últimos 14 puntos</span>}>
              {loading && !indicators ? (
                <p className="muted"><Spinner /> Cargando…</p>
              ) : (
                <ChartPanel title="Ventas por día" points={revenuePoints} formatValue={formatMoney} />
              )}
            </Card>
            <Card title="Ganancia por día" actions={<span className="muted small">Ventas − costo</span>}>
              {loading && !indicators ? (
                <p className="muted"><Spinner /> Cargando…</p>
              ) : (
                <ChartPanel title="Ganancia por día" points={profitPoints} formatValue={formatMoney} />
              )}
            </Card>
          </div>

          <Card title="Formas de pago" actions={<span className="muted small">En el rango</span>}>
            {indicators && indicators.payments.length > 0 ? (
              <ul className="list">
                {indicators.payments.map((payment) => (
                  <li className="list-row" key={payment.method}>
                    <div>
                      <p className="list-title">{paymentMethodLabel(payment.method)}</p>
                      <p className="muted small">
                        {formatNumber(payment.count)} venta{payment.count === 1 ? '' : 's'}
                      </p>
                    </div>
                    <strong>{formatMoney(payment.amount)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Sin ventas en el rango" description="Prueba con otro rango de fechas." />
            )}
            {indicators && indicators.payments.length > 0 && (
              <p className="payment-total-row">
                <span>
                  Total ventas ({formatNumber(indicators.salesCount)} ticket
                  {indicators.salesCount === 1 ? '' : 's'})
                </span>
                <strong>{formatMoney(indicators.totalAmount)}</strong>
              </p>
            )}
            {indicators && indicators.voidedCount > 0 && (
              <p className="muted small">
                Anuladas en el rango: {formatNumber(indicators.voidedCount)} ·{' '}
                {formatMoney(indicators.voidedAmount)} (no incluidas en las cifras)
              </p>
            )}
          </Card>
        </>
      )}

      {isAdmin && (
        <div className="grid-2">
          <Card title="Productos más vendidos" actions={<span className="muted small">Por monto</span>}>
            {indicators && indicators.topProducts.length > 0 ? (
              <ul className="list list-scroll">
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
            ) : (
              <EmptyState
                title="Sin ventas en el rango"
                description="No hay productos vendidos en este periodo."
              />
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
              <ul className="list list-scroll">
                {lowStock.slice(0, 5).map((product) => (
                  <li className="list-row" key={product.id}>
                    <div>
                      <p className="list-title">{product.name}</p>
                      <p className="muted small">{product.sku}</p>
                    </div>
                    <span className={product.stock === 0 ? 'badge badge-bad' : 'badge badge-warn'}>
                      {product.stock} / {product.minStock}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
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
