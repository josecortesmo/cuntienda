import { useEffect, useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { ApiError, api } from '../../shared/api/client';
import {
  Alert,
  Button,
  ConfirmDialog,
  DataTable,
  Dialog,
  FilterBar,
  PageHeader,
  Pagination,
  PasswordField,
  SearchField,
  Select,
  StatCard,
  StatusBadge,
  TextField,
  useToast,
  type DataColumn,
} from '../../shared/ui';
import { formatDateTime, formatNumber } from '../../shared/lib';
import {
  validateEmailAddress,
  validateNewPassword,
  validatePersonName,
} from '../../shared/validation';
import { maskEmail, maskPassword, maskPersonName } from '../../shared/inputMasks';
import type { AuthUser, Role, UserItem } from '../../shared/types';

/**
 * Usuarios y roles — dueño: Elizabeth.
 * Contrato: GET/POST /users, GET/PATCH/DELETE /users/:id, PATCH /users/:id/password.
 * Solo ADMIN (la API es la autoridad).
 */

type RoleFilter = 'all' | Role;

type CreateForm = { fullName: string; email: string; password: string; role: Role };
type EditForm = { fullName: string; role: Role; isActive: boolean };
type Errors = Partial<Record<'fullName' | 'email' | 'password', string>>;

const emptyCreate: CreateForm = { fullName: '', email: '', password: '', role: 'CASHIER' };

type Summary = { total: number; active: number; admins: number; cashiers: number };

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function UsersPage({ user }: { user: AuthUser }): ReactElement {
  const notify = useToast();

  const [rows, setRows] = useState<UserItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [summary, setSummary] = useState<Summary | null>(null);

  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(emptyCreate);
  const [createErrors, setCreateErrors] = useState<Errors>({});

  const [editing, setEditing] = useState<UserItem | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({ fullName: '', role: 'CASHIER', isActive: true });
  const [editError, setEditError] = useState<string | null>(null);

  const [resetting, setResetting] = useState<UserItem | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<UserItem | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const result = await api.users.list({
          page,
          limit: 20,
          search: appliedSearch || undefined,
          role: roleFilter === 'all' ? undefined : roleFilter,
        });
        if (!active) return;
        setRows(result.data);
        setTotal(result.meta.total);
        setTotalPages(result.meta.totalPages || 1);
      } catch (err) {
        if (active) setError(err instanceof ApiError ? err.message : 'No se pudieron cargar los usuarios');
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [page, appliedSearch, roleFilter, reloadKey]);

  useEffect(() => {
    let active = true;

    api.users
      .list({ limit: 100 })
      .then((result) => {
        if (!active) return;
        const all = result.data;
        setSummary({
          total: result.meta.total,
          active: all.filter((item) => item.isActive).length,
          admins: all.filter((item) => item.role === 'ADMIN').length,
          cashiers: all.filter((item) => item.role === 'CASHIER').length,
        });
      })
      .catch(() => {
        if (active) setSummary(null);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const columns = useMemo<Array<DataColumn<UserItem>>>(() => [
    {
      key: 'user',
      header: 'Usuario',
      render: (row) => (
        <div className="user-cell">
          <span className="avatar" aria-hidden="true">{initials(row.fullName)}</span>
          <div className="user-cell-meta">
            <p className="user-name">
              {row.fullName}
              {row.id === user.id && <> <StatusBadge tone="soft">tú</StatusBadge></>}
            </p>
            <p className="muted small">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Rol',
      render: (row) => (
        <StatusBadge tone={row.role === 'ADMIN' ? 'gold' : 'soft'}>
          {row.role === 'ADMIN' ? 'Administrador' : 'Cajero'}
        </StatusBadge>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (row) => (
        <StatusBadge tone={row.isActive ? 'ok' : 'off'}>
          {row.isActive ? 'Activo' : 'Inactivo'}
        </StatusBadge>
      ),
    },
    { key: 'createdAt', header: 'Creado', render: (row) => <span className="muted small">{formatDateTime(row.createdAt)}</span> },
  ], [user.id]);

  function openCreate(): void {
    setCreateForm(emptyCreate);
    setCreateErrors({});
    setCreating(true);
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const next: Errors = {};
    const name = validatePersonName(createForm.fullName);
    if (name.error) next.fullName = name.error;
    const email = validateEmailAddress(createForm.email);
    if (email.error) next.email = email.error;
    const passwordError = validateNewPassword(createForm.password);
    if (passwordError) next.password = passwordError;
    setCreateErrors(next);
    if (name.value === null || email.value === null || passwordError !== null) return;

    setBusy(true);
    try {
      await api.users.create({
        fullName: name.value,
        email: email.value,
        password: createForm.password,
        role: createForm.role,
      });
      notify('success', 'Usuario creado.');
      setCreating(false);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setCreateErrors({ email: err instanceof ApiError ? err.message : 'No se pudo crear el usuario' });
    } finally {
      setBusy(false);
    }
  }

  function openEdit(target: UserItem): void {
    setEditForm({ fullName: target.fullName, role: target.role, isActive: target.isActive });
    setEditError(null);
    setEditing(target);
  }

  async function submitEdit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!editing) return;
    const name = validatePersonName(editForm.fullName);
    if (name.error || name.value === null) {
      setEditError(name.error);
      return;
    }
    setEditError(null);
    setBusy(true);
    try {
      await api.users.update(editing.id, {
        fullName: name.value,
        role: editForm.role,
        isActive: editForm.isActive,
      });
      notify('success', 'Usuario actualizado.');
      setEditing(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'No se pudo actualizar el usuario');
    } finally {
      setBusy(false);
    }
  }

  async function submitReset(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!resetting) return;
    const passwordError = validateNewPassword(newPassword);
    if (passwordError) {
      setResetError(passwordError);
      return;
    }
    setResetError(null);
    setBusy(true);
    try {
      await api.users.resetPassword(resetting.id, newPassword);
      notify('success', 'Contraseña restablecida.');
      setResetting(null);
      setNewPassword('');
    } catch (err) {
      setResetError(err instanceof ApiError ? err.message : 'No se pudo restablecer la contraseña');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeactivate(): Promise<void> {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.users.deactivate(deleting.id);
      notify('success', 'Usuario desactivado.');
      setDeleting(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'No se pudo desactivar el usuario');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Administración"
        title="Usuarios"
        description={`${formatNumber(total)} cuenta${total === 1 ? '' : 's'} del sistema.`}
        actions={<Button onClick={openCreate}>Nuevo usuario</Button>}
      />

      <section className="kpis" aria-label="Resumen de usuarios">
        <StatCard label="Cuentas" value={summary ? formatNumber(summary.total) : '—'} />
        <StatCard label="Activas" value={summary ? formatNumber(summary.active) : '—'} tone="ok" />
        <StatCard
          label="Administradores"
          value={summary ? formatNumber(summary.admins) : '—'}
          tone="gold"
        />
        <StatCard label="Cajeros" value={summary ? formatNumber(summary.cashiers) : '—'} />
      </section>

      <FilterBar>
        <SearchField
          id="users-search"
          label="Buscar usuario"
          value={search}
          onChange={setSearch}
          placeholder="Buscar por nombre o correo…"
        />
        <label className="checkbox">
          <span className="sr-only">Rol</span>
          <select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value as RoleFilter);
              setPage(1);
            }}
          >
            <option value="all">Todos los roles</option>
            <option value="ADMIN">Administrador</option>
            <option value="CASHIER">Cajero</option>
          </select>
        </label>
      </FilterBar>

      {error && <Alert tone="error">{error}</Alert>}

      {loading ? (
        <p className="muted"><span className="spinner" aria-hidden="true" /> Cargando usuarios…</p>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          empty={
            <div className="empty">
              <p className="empty-title">Sin usuarios</p>
              <p className="empty-text">Crea la primera cuenta del sistema.</p>
            </div>
          }
          actions={(row) => (
            <>
              <button type="button" className="link-btn" onClick={() => openEdit(row)}>Editar</button>
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setNewPassword('');
                  setResetError(null);
                  setResetting(row);
                }}
              >
                Contraseña
              </button>
              {row.isActive && row.id !== user.id && (
                <button type="button" className="link-btn danger" onClick={() => setDeleting(row)}>
                  Desactivar
                </button>
              )}
            </>
          )}
        />
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} label="Paginación de usuarios" />

      {creating && (
        <Dialog
          title="Nuevo usuario"
          onClose={() => setCreating(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setCreating(false)}>Cancelar</Button>
              <Button type="submit" form="user-create" loading={busy}>Crear</Button>
            </>
          }
        >
          <form id="user-create" className="form-grid" onSubmit={(event) => void submitCreate(event)} noValidate>
            <TextField
              id="user-fullname"
              label="Nombre completo"
              value={createForm.fullName}
              onChange={(value) => setCreateForm({ ...createForm, fullName: value })}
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
              onChange={(value) => setCreateForm({ ...createForm, email: value })}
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
              onChange={(value) => setCreateForm({ ...createForm, password: value })}
              autoComplete="new-password"
              error={createErrors.password}
              hint="Mínimo 8, con letra y número, sin espacios."
              maxLength={72}
              mask={(value) => maskPassword(value, 72)}
              required
            />
            <Select
              id="user-role"
              label="Rol"
              value={createForm.role}
              onChange={(value) => setCreateForm({ ...createForm, role: value })}
              options={[
                { value: 'CASHIER', label: 'Cajero' },
                { value: 'ADMIN', label: 'Administrador' },
              ]}
            />
          </form>
        </Dialog>
      )}

      {editing && (
        <Dialog
          title="Editar usuario"
          onClose={() => setEditing(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button type="submit" form="user-edit" loading={busy}>Guardar</Button>
            </>
          }
        >
          <form id="user-edit" className="form-grid" onSubmit={(event) => void submitEdit(event)} noValidate>
            <p className="muted small form-span">{editing.email}</p>
            <TextField
              id="user-edit-name"
              label="Nombre completo"
              value={editForm.fullName}
              onChange={(value) => setEditForm({ ...editForm, fullName: value })}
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
              onChange={(value) => setEditForm({ ...editForm, role: value })}
              options={[
                { value: 'CASHIER', label: 'Cajero' },
                { value: 'ADMIN', label: 'Administrador' },
              ]}
            />
            <label className="checkbox form-span">
              <input
                type="checkbox"
                checked={editForm.isActive}
                disabled={editing.id === user.id}
                onChange={(event) => setEditForm({ ...editForm, isActive: event.target.checked })}
              />
              Usuario activo
            </label>
            {editing.id === user.id && (
              <p className="muted small form-span">No puedes desactivar tu propia cuenta.</p>
            )}
          </form>
        </Dialog>
      )}

      {resetting && (
        <Dialog
          title="Restablecer contraseña"
          onClose={() => setResetting(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setResetting(null)}>Cancelar</Button>
              <Button type="submit" form="user-reset" loading={busy}>Restablecer</Button>
            </>
          }
        >
          <form id="user-reset" className="form-grid" onSubmit={(event) => void submitReset(event)} noValidate>
            <p className="muted small form-span">{resetting.email}</p>
            <div className="form-span">
              <PasswordField
                id="user-reset-password"
                label="Nueva contraseña"
                value={newPassword}
                onChange={setNewPassword}
                autoComplete="new-password"
                error={resetError}
                hint="Mínimo 8, con letra y número, sin espacios."
                maxLength={72}
                mask={(value) => maskPassword(value, 72)}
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
          onConfirm={() => void confirmDeactivate()}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
