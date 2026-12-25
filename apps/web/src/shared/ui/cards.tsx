import type { ReactElement, ReactNode } from 'react';
import { EmptyState } from './actions';

/* ---------- Card / Section · Cristian ---------- */
export function Card({
  title,
  actions,
  children,
  className = '',
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}): ReactElement {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || actions) && (
        <header className="card-head">
          {title && <h2>{title}</h2>}
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

/* ---------- PageHeader · Cristian ---------- */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}): ReactElement {
  return (
    <header className="page-head">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

/* ---------- StatCard · Steven ---------- */
export function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'warn' | 'ok' | 'gold';
}): ReactElement {
  const valueClass =
    tone === 'warn'
      ? 'kpi-value kpi-warn'
      : tone === 'ok'
        ? 'kpi-value kpi-ok'
        : tone === 'gold'
          ? 'kpi-value kpi-gold'
          : 'kpi-value';
  return (
    <article className="kpi">
      <p className="kpi-label">{label}</p>
      <p className={valueClass}>{value}</p>
      {hint && <p className="muted small">{hint}</p>}
    </article>
  );
}

/* ---------- ChartPanel · Steven ---------- */
export function ChartPanel({
  points,
  title,
  formatValue = (value) => String(value),
}: {
  points: Array<{ label: string; value: number; hint?: string }>;
  title: string;
  formatValue?: (value: number) => string;
}): ReactElement {
  if (points.length === 0) {
    return <EmptyState title="Aún no hay datos" description="Registra movimientos para ver el gráfico." />;
  }

  const max = Math.max(1, ...points.map((point) => point.value));
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const compact = new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 });
  const axisLabel = (value: number): string => (value === 0 ? '$ 0' : `$ ${compact.format(value)}`);

  return (
    <div className="chart-wrap">
      <div className="chart" role="img" aria-label={title}>
        <div className="chart-axis" aria-hidden="true">
          <span>{axisLabel(max)}</span>
          <span>{axisLabel(max / 2)}</span>
          <span>$ 0</span>
        </div>
        <div className="chart-plot">
          {points.map((point) => {
            const bucket = Math.min(100, Math.max(2, Math.round((point.value / max) * 100 / 5) * 5));
            const detail = `${point.label}: ${formatValue(point.value)}${point.hint ? ` · ${point.hint}` : ''}`;
            return (
              <div className="chart-col" key={point.label} title={detail}>
                <div className={`chart-bar bar-${bucket}`} />
                <span className="chart-x">{point.label}</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="chart-footer">
        <span>Máximo: <strong>{formatValue(max)}</strong></span>
        <span>Total: <strong>{formatValue(total)}</strong></span>
      </div>
      <ul className="sr-only">
        {points.map((point) => (
          <li key={point.label}>
            {point.label}: {formatValue(point.value)}
            {point.hint ? ` (${point.hint})` : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}
