import type { ReactElement, ReactNode } from 'react';
import { Button, EmptyState } from './actions';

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
