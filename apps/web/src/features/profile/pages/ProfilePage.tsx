import {
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';

import { ApiError } from '../../../shared/api/http';
import { authApi } from '../../auth/api';
import {
  Alert,
  Button,
  PageHeader,
  PasswordField,
} from '../../../shared/ui';
import {
  LIMITS,
  passwordLengthHint,
  validateNewPassword,
} from '../../../shared/validation';
import { maskPassword } from '../../../shared/input';

import type { AuthUser } from '../../../shared/types';

/**
 * Perfil propio y cambio de contraseña.
 * Disponible para administradores y cajeros.
 * Responsable: Cristian.
 */
export function ProfilePage({
  user,
}: {
  user: AuthUser;
}): ReactElement {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const submitting = useRef(false);

  function clearFeedback(): void {
    setError(null);
    setSuccess(false);
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (submitting.current) return;

    clearFeedback();

    if (currentPassword.length === 0) {
      setError('La contraseña actual es obligatoria.');
      return;
    }

    const passwordError = validateNewPassword(newPassword);

    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (currentPassword === newPassword) {
      setError(
        'La nueva contraseña debe ser diferente de la actual.',
      );
      return;
    }

    if (newPassword !== confirmation) {
      setError('Las contraseñas nuevas no coinciden.');
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      await authApi.changePassword(
        currentPassword,
        newPassword,
      );

      setCurrentPassword('');
      setNewPassword('');
      setConfirmation('');
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cambiar la contraseña. Intenta nuevamente.',
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Mi cuenta"
        title="Mi perfil"
        description="Consulta tu información personal y protege el acceso a tu cuenta."
      />

      <div className="grid-2">
        <section
          className="card"
          aria-label="Información personal"
        >
          <div className="card-head">
            <h2>Información personal</h2>
          </div>

          <div>
            <p className="muted small">Nombre completo</p>
            <p>{user.fullName}</p>
          </div>

          <div>
            <p className="muted small">Correo electrónico</p>
            <p className="profile-email">
              {user.email}
            </p>
          </div>

          <div>
            <p className="muted small">Rol asignado</p>
            <span className="badge badge-ok">
              {user.role === 'ADMIN'
                ? 'Administrador'
                : 'Cajero'}
            </span>
          </div>

          <Alert tone="info">
            Los cambios de información personal y permisos
            deben ser realizados por un administrador autorizado.
          </Alert>
        </section>

        <form
          className="card"
          aria-label="Cambiar contraseña"
          onSubmit={(event) => void submit(event)}
          noValidate
        >
          <div className="card-head">
            <h2>Seguridad de la cuenta</h2>
          </div>

          <p className="muted small">
            Utiliza una contraseña nueva que no compartas
            con otras personas.
          </p>

          <fieldset
            disabled={loading}
            className="profile-password-fields"
          >
            <PasswordField
              id="profile-current-password"
              label="Contraseña actual"
              value={currentPassword}
              onChange={(value) => {
                setCurrentPassword(value);
                clearFeedback();
              }}
              autoComplete="current-password"
              required
            />

            <PasswordField
              id="profile-new-password"
              label="Nueva contraseña"
              value={newPassword}
              onChange={(value) => {
                setNewPassword(value);
                clearFeedback();
              }}
              autoComplete="new-password"
              hint={passwordLengthHint(newPassword)}
              hintLive
              maxLength={LIMITS.passwordMax * 2}
              mask={(value) => maskPassword(value, LIMITS.passwordMax)}
              required
            />

            <PasswordField
              id="profile-confirm-password"
              label="Confirmar nueva contraseña"
              value={confirmation}
              onChange={(value) => {
                setConfirmation(value);
                clearFeedback();
              }}
              autoComplete="new-password"
              maxLength={LIMITS.passwordMax * 2}
              mask={(value) => maskPassword(value, LIMITS.passwordMax)}
              required
            />

            <Button type="submit" block loading={loading}>
              Cambiar contraseña
            </Button>
          </fieldset>

          {error && <Alert tone="error">{error}</Alert>}

          {success && (
            <Alert tone="success">
              Contraseña actualizada correctamente.
            </Alert>
          )}
        </form>
      </div>
    </div>
  );
}
