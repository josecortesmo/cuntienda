import { useMemo, type ReactElement } from 'react';
import { DataTable, StatusBadge, type DataColumn } from '../../../shared/ui';
import { formatDateTime } from '../../../shared/utils';
import type { UserItem } from '../../../shared/types';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function UsersTable({
  rows,
  loading,
  currentUserId,
  onEdit,
  onResetPassword,
  onDeactivate,
}: {
  rows: UserItem[];
  loading: boolean;
  currentUserId: string;
  onEdit: (user: UserItem) => void;
  onResetPassword: (user: UserItem) => void;
  onDeactivate: (user: UserItem) => void;
}): ReactElement {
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
              {row.id === currentUserId && <> <StatusBadge tone="soft">tú</StatusBadge></>}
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
  ], [currentUserId]);

  if (loading) return <p className="muted"><span className="spinner" aria-hidden="true" /> Cargando usuarios…</p>;

  return (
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
          <button type="button" className="link-btn" onClick={() => onEdit(row)}>Editar</button>
          <button type="button" className="link-btn" onClick={() => onResetPassword(row)}>Contraseña</button>
          {row.isActive && row.id !== currentUserId && (
            <button type="button" className="link-btn danger" onClick={() => onDeactivate(row)}>
              Desactivar
            </button>
          )}
        </>
      )}
    />
  );
}
