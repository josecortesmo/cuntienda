import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { maskDecimal, maskDigits } from '../input';
import { Icon } from './icons';

/* ---------- FormField · Elizabeth ---------- */
export function FormField({
  id,
  label,
  hint,
  hintLive = false,
  error,
  required = false,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  hintLive?: boolean;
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
        <span
          id={describedBy}
          className="field-hint"
          aria-live={hintLive ? 'polite' : undefined}
          aria-atomic={hintLive ? true : undefined}
        >
          {hint}
        </span>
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
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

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
        ref={inputRef}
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
  hintLive = false,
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
  hintLive?: boolean;
  maxLength?: number;
  autoFocus?: boolean;
  mask?: (value: string) => string;
}): ReactElement {
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  return (
    <FormField
      id={id}
      label={label}
      error={error}
      hint={hint}
      hintLive={hintLive}
      required={required}
    >
      <div className="input-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(mask ? mask(event.target.value) : event.target.value)}
          autoComplete={autoComplete}
          required={required}
          maxLength={maxLength}
          ref={inputRef}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          className="input-icon-btn"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} />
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
