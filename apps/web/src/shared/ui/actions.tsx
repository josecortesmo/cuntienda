import type { ReactElement, ReactNode } from 'react';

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
