import type { FormEvent, ReactElement } from 'react';
import { Button, ConfirmDialog, Dialog, PasswordField, Select, TextField } from '../../../shared/ui';
import { maskEmail, maskPassword, maskPersonName } from '../../../shared/input';
import type { Role, UserItem } from '../../../shared/types';
import { LIMITS, passwordLengthHint } from '../../../shared/validation';
import type { UserCreateForm, UserEditForm, UserFormErrors } from '../model/forms';

const roleOptions: Array<{ value: Role; label: string }> = [
  { value: 'CASHIER', label: 'Cajero' },
  { value: 'ADMIN', label: 'Administrador' },
];

export function UserDialogs({
  creating,
  createForm,
  createErrors,
  onCreateFormChange,
  onSubmitCreate,
  onCloseCreate,
  editing,
  editForm,
  editError,
  onEditFormChange,
  onSubmitEdit,
  onCloseEdit,
  resetting,
  newPassword,
  onNewPasswordChange,
  resetError,
  onSubmitReset,
  onCloseReset,
  deleting,
  onConfirmDeactivate,
  onCloseDeactivate,
  currentUserId,
  busy,
}: {
  creating: boolean;
  createForm: UserCreateForm;
  createErrors: UserFormErrors;
  onCreateFormChange: (next: UserCreateForm) => void;
  onSubmitCreate: (event: FormEvent<HTMLFormElement>) => void;
  onCloseCreate: () => void;
  editing: UserItem | null;
  editForm: UserEditForm;
  editError: string | null;
  onEditFormChange: (next: UserEditForm) => void;
  onSubmitEdit: (event: FormEvent<HTMLFormElement>, target: UserItem) => void;
  onCloseEdit: () => void;
  resetting: UserItem | null;
  newPassword: string;
  onNewPasswordChange: (value: string) => void;
  resetError: string | null;
  onSubmitReset: (event: FormEvent<HTMLFormElement>, target: UserItem) => void;
  onCloseReset: () => void;
  deleting: UserItem | null;
  onConfirmDeactivate: (target: UserItem) => void;
  onCloseDeactivate: () => void;
  currentUserId: string;
  busy: boolean;
}): ReactElement {
  return (
    <>
      {creating && (
        <Dialog
          title="Nuevo usuario"
          onClose={onCloseCreate}
          footer={
            <>
              <Button variant="ghost" onClick={onCloseCreate}>Cancelar</Button>
              <Button type="submit" form="user-create" loading={busy}>Crear</Button>
            </>
          }
        >
          <form id="user-create" className="form-grid" onSubmit={(event) => void onSubmitCreate(event)} noValidate>
            <TextField
              id="user-fullname"
              label="Nombre completo"
              value={createForm.fullName}
              onChange={(value) => onCreateFormChange({ ...createForm, fullName: value })}
              error={createErrors.fullName}
              hint="3 a 120 caracteres. Se eliminan espacios extra."
              maxLength={120}
              mask={(value) => maskPersonName(value, 120)}
              required
            />
            <TextField
              id="user-email"
              label="Correo"
              type="email"
              value={createForm.email}
              onChange={(value) => onCreateFormChange({ ...createForm, email: value })}
              error={createErrors.email}
              hint="Se guarda en minúsculas."
              autoComplete="off"
              maxLength={254}
              mask={(value) => maskEmail(value, 254)}
              required
            />
            <PasswordField
              id="user-password"
              label="Contraseña inicial"
              value={createForm.password}
              onChange={(value) => onCreateFormChange({ ...createForm, password: value })}
              autoComplete="new-password"
              error={createErrors.password}
              hint={passwordLengthHint(createForm.password)}
              hintLive
              maxLength={LIMITS.passwordMax * 2}
              mask={(value) => maskPassword(value, LIMITS.passwordMax)}
              required
            />
            <Select
              id="user-role"
              label="Rol"
              value={createForm.role}
              onChange={(value) => onCreateFormChange({ ...createForm, role: value })}
              options={roleOptions}
            />
          </form>
        </Dialog>
      )}

      {editing && (
        <Dialog
          title="Editar usuario"
          onClose={onCloseEdit}
          footer={
            <>
              <Button variant="ghost" onClick={onCloseEdit}>Cancelar</Button>
              <Button type="submit" form="user-edit" loading={busy}>Guardar</Button>
            </>
          }
        >
          <form id="user-edit" className="form-grid" onSubmit={(event) => void onSubmitEdit(event, editing)} noValidate>
            <p className="muted small form-span">{editing.email}</p>
            <TextField
              id="user-edit-name"
              label="Nombre completo"
              value={editForm.fullName}
              onChange={(value) => onEditFormChange({ ...editForm, fullName: value })}
              error={editError}
              hint="3 a 120 caracteres. Se eliminan espacios extra."
              maxLength={120}
              mask={(value) => maskPersonName(value, 120)}
              required
            />
            <Select
              id="user-edit-role"
              label="Rol"
              value={editForm.role}
              onChange={(value) => onEditFormChange({ ...editForm, role: value })}
              options={roleOptions}
            />
            <label className="checkbox form-span">
              <input
                type="checkbox"
                checked={editForm.isActive}
                disabled={editing.id === currentUserId}
                onChange={(event) => onEditFormChange({ ...editForm, isActive: event.target.checked })}
              />
              Usuario activo
            </label>
            {editing.id === currentUserId && (
              <p className="muted small form-span">No puedes desactivar tu propia cuenta.</p>
            )}
          </form>
        </Dialog>
      )}

      {resetting && (
        <Dialog
          title="Restablecer contraseña"
          onClose={onCloseReset}
          footer={
            <>
              <Button variant="ghost" onClick={onCloseReset}>Cancelar</Button>
              <Button type="submit" form="user-reset" loading={busy}>Restablecer</Button>
            </>
          }
        >
          <form id="user-reset" className="form-grid" onSubmit={(event) => void onSubmitReset(event, resetting)} noValidate>
            <p className="muted small form-span">{resetting.email}</p>
            <div className="form-span">
              <PasswordField
                id="user-reset-password"
                label="Nueva contraseña"
                value={newPassword}
                onChange={onNewPasswordChange}
                autoComplete="new-password"
                error={resetError}
                hint={passwordLengthHint(newPassword)}
                hintLive
                maxLength={LIMITS.passwordMax * 2}
                mask={(value) => maskPassword(value, LIMITS.passwordMax)}
                required
                autoFocus
              />
            </div>
          </form>
        </Dialog>
      )}

      {deleting && (
        <ConfirmDialog
          title="Desactivar usuario"
          message={
            <p>
              ¿Desactivar a <strong>{deleting.fullName}</strong>? No podrá iniciar sesión hasta que
              lo reactives.
            </p>
          }
          confirmLabel="Desactivar"
          loading={busy}
          onConfirm={() => onConfirmDeactivate(deleting)}
          onClose={onCloseDeactivate}
        />
      )}
    </>
  );
}
