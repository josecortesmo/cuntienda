import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { ApiError } from '../../../shared/api/http';
import { usersApi } from '../api';
import { Alert, Button, FilterBar, PageHeader, Pagination, SearchField, StatCard, useToast } from '../../../shared/ui';
import { formatNumber } from '../../../shared/utils';
import {
  validateEmailAddress,
  validateNewPassword,
  validatePersonName,
} from '../../../shared/validation';
import { UserDialogs } from '../components/UserDialogs';
import { UsersTable } from '../components/UsersTable';
import {
  EMPTY_USER_CREATE,
  type UserCreateForm,
  type UserEditForm,
  type UserFormErrors,
  type UserSummary,
} from '../model/forms';
import type { AuthUser, Role, UserItem } from '../../../shared/types';

type RoleFilter = 'all' | Role;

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
  const [summary, setSummary] = useState<UserSummary | null>(null);

  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState<UserCreateForm>(EMPTY_USER_CREATE);
  const [createErrors, setCreateErrors] = useState<UserFormErrors>({});

  const [editing, setEditing] = useState<UserItem | null>(null);
  const [editForm, setEditForm] = useState<UserEditForm>({ fullName: '', role: 'CASHIER', isActive: true });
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
        const result = await usersApi.list({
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

    usersApi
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

  function openCreate(): void {
    setCreateForm(EMPTY_USER_CREATE);
    setCreateErrors({});
    setCreating(true);
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const next: UserFormErrors = {};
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
      await usersApi.create({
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
      await usersApi.update(editing.id, {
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
      await usersApi.resetPassword(resetting.id, newPassword);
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
      await usersApi.deactivate(deleting.id);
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

      <UsersTable
        rows={rows}
        loading={loading}
        currentUserId={user.id}
        onEdit={openEdit}
        onResetPassword={(target) => {
          setNewPassword('');
          setResetError(null);
          setResetting(target);
        }}
        onDeactivate={setDeleting}
      />

      <Pagination page={page} totalPages={totalPages} onChange={setPage} label="Paginación de usuarios" />

      <UserDialogs
        creating={creating}
        createForm={createForm}
        createErrors={createErrors}
        onCreateFormChange={(next) => {
          setCreateForm(next);
          if (next.password !== createForm.password) {
            setCreateErrors((current) => ({ ...current, password: undefined }));
          }
        }}
        onSubmitCreate={submitCreate}
        onCloseCreate={() => setCreating(false)}
        editing={editing}
        editForm={editForm}
        editError={editError}
        onEditFormChange={setEditForm}
        onSubmitEdit={submitEdit}
        onCloseEdit={() => setEditing(null)}
        resetting={resetting}
        newPassword={newPassword}
        onNewPasswordChange={(value) => {
          setNewPassword(value);
          setResetError(null);
        }}
        resetError={resetError}
        onSubmitReset={submitReset}
        onCloseReset={() => setResetting(null)}
        deleting={deleting}
        onConfirmDeactivate={() => { void confirmDeactivate(); }}
        onCloseDeactivate={() => setDeleting(null)}
        currentUserId={user.id}
        busy={busy}
      />
    </div>
  );
}
