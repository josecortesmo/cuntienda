import { useState, type FormEvent, type ReactElement } from 'react';
import { ApiError, api } from '../../shared/api/client';
import { branding } from '../../config/branding';
import { normalizeEmail } from '../../shared/validation';
import { maskEmail, maskPassword } from '../../shared/inputMasks';
import { Alert, BrandMark, Button, PasswordField, TextField } from '../../shared/ui';
import type { LoginResponse } from '../../shared/types';

/**
 * Autenticación — dueño: Cristian.
 * Contrato: POST /auth/login. La sesión se mantiene en memoria (App).
 */
export function LoginPage({ onLogin }: { onLogin: (result: LoginResponse) => void }): ReactElement {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await api.auth.login(normalizeEmail(email), password);
      onLogin(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth">
      <section className="auth-brand">
        <BrandMark />
        <h1>{branding.tagline}</h1>
        <p className="auth-lede">{branding.description}</p>
        <ul className="auth-points">
          <li>Inventario con costo, precio y stock mínimo</li>
          <li>Usuarios y roles bajo control</li>
          <li>Operación rápida en mostrador</li>
        </ul>
      </section>

      <section className="auth-panel">
        <form className="card auth-form" onSubmit={(event) => void submit(event)} noValidate>
          <div>
            <h2>Iniciar sesión</h2>
            <p className="muted">Accede con tu cuenta de {branding.appName}.</p>
          </div>

          <TextField
            id="login-email"
            label="Correo"
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="username"
            placeholder="admin@cuntienda.local"
            maxLength={254}
            mask={(value) => maskEmail(value, 254)}
            required
            autoFocus
          />

          <PasswordField
            id="login-password"
            label="Contraseña"
            value={password}
            onChange={setPassword}
            maxLength={72}
            mask={(value) => maskPassword(value, 72)}
            required
          />

          {error && <Alert tone="error">{error}</Alert>}

          <Button type="submit" block loading={loading}>
            Entrar
          </Button>

          <p className="muted small">
            La sesión se mantiene hasta que cierres sesión o pase 1 hora sin actividad.
          </p>
        </form>

        <p className="auth-foot">{branding.appName} · Plataforma de gestión comercial</p>
      </section>
    </div>
  );
}
