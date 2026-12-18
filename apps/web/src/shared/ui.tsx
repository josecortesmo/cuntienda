import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { branding } from '../config/branding';
import { api } from './api/client';
import { maskDecimal, maskDigits } from './inputMasks';
import type { Health } from './types';

/* =====================================================================
 * Catálogo compartido de CUNTienda
 * Dueños según el plan: Cristian (base/navegación), Elizabeth (datos),
 * Steven (feedback/visualización). Nadie duplica variantes.
 * ===================================================================== */

/* ---------- BrandMark · Cristian ---------- */
export function BrandMark({ compact = false }: { compact?: boolean }): ReactElement {
  return (
    <span className="logo">
      <svg className="logo-mark" viewBox="0 0 48 48" role="img" aria-label={branding.appName} focusable="false">
        <defs>
          <linearGradient id="ct-brand" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff3c4" />
            <stop offset="45%" stopColor="#f5c95a" />
            <stop offset="100%" stopColor="#b8862b" />
          </linearGradient>
          <linearGradient id="ct-brand-bg" x1="0" y1="0" x2="0.6" y2="1">
            <stop offset="0%" stopColor="#2a1f0c" />
            <stop offset="55%" stopColor="#100b05" />
            <stop offset="100%" stopColor="#050302" />
          </linearGradient>
          <linearGradient id="ct-brand-bag" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5c95a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#b8862b" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="14" fill="url(#ct-brand-bg)" stroke="url(#ct-brand)" strokeWidth="1.7" />
        <rect x="4.6" y="4.6" width="38.8" height="38.8" rx="11.5" fill="none" stroke="#ffe9a8" strokeOpacity="0.16" strokeWidth="0.9" />
        <path
          d="M13.5 18h21l2 16.4a3.2 3.2 0 0 1-3.18 3.6H14.68a3.2 3.2 0 0 1-3.18-3.6L13.5 18Z"
          fill="url(#ct-brand-bag)"
          stroke="url(#ct-brand)"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M18.4 18v-2.6a5.6 5.6 0 0 1 11.2 0V18"
          fill="none"
          stroke="url(#ct-brand)"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M24 22.6l1.9 4.1 4.1 1.9-4.1 1.9-1.9 4.1-1.9-4.1-4.1-1.9 4.1-1.9 1.9-4.1Z"
          fill="url(#ct-brand)"
        />
      </svg>
      {!compact && (
        <span
          className={
            branding.optionalBrand.enabled
              ? 'logo-type logo-type--co-branded'
              : 'logo-type'
          }
        >
          {branding.wordmark}
          <span className="logo-dot">.</span>
          {branding.optionalBrand.enabled && (
            <span className="logo-optional-brand">
              {branding.optionalBrand.name}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/* ---------- Button · Cristian ---------- */
export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md';

const buttonClass: Record<ButtonVariant, string> = {
  primary: 'btn-gold',
  secondary: '',
  danger: 'btn-danger',
  ghost: 'btn-ghost',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  block = false,
  className = '',
  onClick,
  children,
  form,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  block?: boolean;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
  form?: string;
}): ReactElement {
  const classes = ['btn', buttonClass[variant], size === 'sm' ? 'btn-sm' : '', block ? 'btn-block' : '', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      onClick={onClick}
      form={form}
      aria-busy={loading || undefined}
    >
      {loading ? <><Spinner /> {children}</> : children}
    </button>
  );
}

/* ---------- IconButton · Cristian ---------- */
export function IconButton({
  label,
  onClick,
  children,
  type = 'button',
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  type?: 'button' | 'submit';
}): ReactElement {
  return (
    <button type={type} className="icon-btn" onClick={onClick} aria-label={label} title={label}>
      {children}
    </button>
  );
}

/* ---------- Spinner · Steven ---------- */
export function Spinner(): ReactElement {
  return <span className="spinner" aria-hidden="true" />;
}

/* ---------- EmptyState · Steven ---------- */
export function EmptyState({ title, description }: { title: string; description?: string }): ReactElement {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {description && <p className="empty-text">{description}</p>}
    </div>
  );
}

/* ---------- ErrorState · Steven ---------- */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }): ReactElement {
  return (
    <div className="alert alert-error" role="alert">
      <span>{message}</span>
      {onRetry && <Button variant="ghost" size="sm" onClick={onRetry}>Reintentar</Button>}
    </div>
  );
}

/* ---------- Alert · Cristian ---------- */
export function Alert({
  tone = 'error',
  children,
}: {
  tone?: 'error' | 'info' | 'success';
  children: ReactNode;
}): ReactElement {
  const role = tone === 'error' ? 'alert' : 'status';
  return (
    <div className={`alert alert-${tone}`} role={role}>
      {children}
    </div>
  );
}

/* ---------- FormField · Elizabeth ---------- */
export function FormField({
  id,
  label,
  hint,
  error,
  required = false,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
}): ReactElement {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <span id={describedBy} className="field-error" role="alert">{error}</span>
      ) : hint ? (
        <span id={describedBy} className="field-hint">{hint}</span>
      ) : null}
    </div>
  );
}

/* ---------- TextField · Cristian ---------- */
export function TextField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  autoComplete,
  required = false,
  error,
  hint,
  maxLength,
  autoFocus = false,
  mask,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'search';
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
  maxLength?: number;
  autoFocus?: boolean;
  mask?: (value: string) => string;
}): ReactElement {
  return (
    <FormField id={id} label={label} hint={hint} error={error} required={required}>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(mask ? mask(event.target.value) : event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        maxLength={maxLength}
        autoFocus={autoFocus}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />
    </FormField>
  );
}

/* ---------- PasswordField · Cristian ---------- */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete = 'current-password',
  required = false,
  error,
  hint,
  maxLength,
  autoFocus = false,
  mask,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
  maxLength?: number;
  autoFocus?: boolean;
  mask?: (value: string) => string;
}): ReactElement {
  const [visible, setVisible] = useState(false);
  return (
    <FormField id={id} label={label} error={error} hint={hint} required={required}>
      <div className="input-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(mask ? mask(event.target.value) : event.target.value)}
          autoComplete={autoComplete}
          required={required}
          maxLength={maxLength}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          className="ghost-btn"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
    </FormField>
  );
}

/* ---------- NumberField · Elizabeth ---------- */
export function NumberField({
  id,
  label,
  value,
  onChange,
  step = 1,
  maxDigits = 10,
  required = false,
  error,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  step?: number;
  maxDigits?: number;
  required?: boolean;
  error?: string | null;
  hint?: string;
}): ReactElement {
  const allowDecimal = step < 1;
  return (
    <FormField id={id} label={label} hint={hint} error={error} required={required}>
      <input
        id={id}
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        value={value}
        onChange={(event) =>
          onChange(
            allowDecimal
              ? maskDecimal(event.target.value)
              : maskDigits(event.target.value, maxDigits),
          )
        }
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      />
    </FormField>
  );
}

/* ---------- Select · Elizabeth ---------- */
export function Select<T extends string>({
  id,
  label,
  value,
  onChange,
  options,
  error,
  required = false,
}: {
  id: string;
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
  error?: string | null;
  required?: boolean;
}): ReactElement {
  return (
    <FormField id={id} label={label} error={error} required={required}>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        required={required}
        aria-invalid={error ? true : undefined}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </FormField>
  );
}

/* ---------- SearchField · Elizabeth ---------- */
export function SearchField({
  id,
  label,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}): ReactElement {
  return (
    <div className="search">
      <label htmlFor={id} className="sr-only">{label}</label>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

/* ---------- FilterBar · Elizabeth ---------- */
export function FilterBar({ children }: { children: ReactNode }): ReactElement {
  return <div className="toolbar">{children}</div>;
}

/* ---------- StatusBadge · Elizabeth ---------- */
export type BadgeTone = 'ok' | 'off' | 'warn' | 'gold' | 'soft' | 'bad';

export function StatusBadge({ tone = 'soft', children }: { tone?: BadgeTone; children: ReactNode }): ReactElement {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

/* ---------- DataTable · Elizabeth ---------- */
export type DataColumn<T> = {
  key: string;
  header: string;
  align?: 'right';
  render: (row: T) => ReactNode;
};

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  actions,
  empty,
}: {
  columns: Array<DataColumn<T>>;
  rows: T[];
  actions?: (row: T) => ReactNode;
  empty?: ReactNode;
}): ReactElement {
  if (rows.length === 0) {
    return <>{empty ?? <EmptyState title="Sin resultados" />}</>;
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.align === 'right' ? 'num' : undefined} scope="col">
                {column.header}
              </th>
            ))}
            {actions && <th className="actions-col" scope="col">Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td key={column.key} className={column.align === 'right' ? 'num' : undefined}>
                  {column.render(row)}
                </td>
              ))}
              {actions && <td className="actions-col">{actions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Pagination · Elizabeth ---------- */
export function Pagination({
  page,
  totalPages,
  onChange,
  label = 'Paginación',
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  label?: string;
}): ReactElement {
  return (
    <nav className="pager" aria-label={label}>
      <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onChange(Math.max(1, page - 1))}>
        Anterior
      </Button>
      <span className="muted small">Página {page} de {totalPages}</span>
      <Button variant="ghost" size="sm" disabled={page >= totalPages} onClick={() => onChange(Math.min(totalPages, page + 1))}>
        Siguiente
      </Button>
    </nav>
  );
}

/* ---------- Dialog · Elizabeth ---------- */
export function Dialog({
  title,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}): ReactElement {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first =
      panelRef.current?.querySelector<HTMLElement>('input:not([type=hidden]), select, textarea') ??
      panelRef.current?.querySelector<HTMLElement>('button');
    first?.focus();

    function onKey(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeRef.current();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={wide ? 'modal modal-wide' : 'modal'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <IconButton label="Cerrar" onClick={onClose}>✕</IconButton>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}

/* ---------- ConfirmDialog · Elizabeth ---------- */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onClose,
}: {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  confirmVariant?: ButtonVariant;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}): ReactElement {
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant={confirmVariant} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="confirm-body">{message}</div>
    </Dialog>
  );
}

/* ---------- Toast · Steven ---------- */
export type ToastKind = 'success' | 'error' | 'info';

type ToastItem = { id: number; kind: ToastKind; text: string };

const ToastContext = createContext<(kind: ToastKind, text: string) => void>(() => {});

export function useToast(): (kind: ToastKind, text: string) => void {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }): ReactElement {
  const [items, setItems] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback((kind: ToastKind, text: string) => {
    const id = Date.now() + Math.random();
    setItems((current) => [...current, { id, kind, text }]);
    window.setTimeout(() => remove(id), 4500);
  }, [remove]);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {items.map((item) => (
          <div key={item.id} className={`toast toast-${item.kind}`} role="status">
            {item.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ---------- HealthBadge · Cristian ---------- */
export function HealthBadge(): ReactElement {
  const [health, setHealth] = useState<Health | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load(): Promise<void> {
      try {
        const result = await api.health();
        if (active) {
          setHealth(result);
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    void load();
    const id = window.setInterval(() => void load(), 30000);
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
