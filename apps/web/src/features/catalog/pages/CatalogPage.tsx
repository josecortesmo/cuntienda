import { useState, type ReactElement } from 'react';
import {
  Alert,
  Button,
  Card,
  ChartPanel,
  ConfirmDialog,
  DataTable,
  Dialog,
  EmptyState,
  NumberField,
  PageHeader,
  Pagination,
  PasswordField,
  SearchField,
  Select,
  Spinner,
  StatCard,
  StatusBadge,
  TextField,
  type DataColumn,
} from '../../../shared/ui';

/**
 * Catálogo vivo (solo desarrollo).
 * Muestra variantes y estados de los componentes compartidos para revisión visual.
 */

type DemoRow = { id: string; name: string; tone: 'ok' | 'off' | 'warn' };

const demoRows: DemoRow[] = [
  { id: '1', name: 'Activo', tone: 'ok' },
  { id: '2', name: 'Inactivo', tone: 'off' },
  { id: '3', name: 'Stock bajo', tone: 'warn' },
];

const columns: Array<DataColumn<DemoRow>> = [
  { key: 'name', header: 'Estado', render: (row) => <StatusBadge tone={row.tone}>{row.name}</StatusBadge> },
  { key: 'id', header: 'ID', align: 'right', hideOnMobile: true, render: (row) => <span className="mono">{row.id}</span> },
];

export function CatalogPage(): ReactElement {
  const [text, setText] = useState('');
  const [amount, setAmount] = useState('10');
  const [role, setRole] = useState<'ADMIN' | 'CASHIER'>('CASHIER');
  const [password, setPassword] = useState('');
  const [dialog, setDialog] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Solo desarrollo"
        title="Catálogo de componentes"
        description="Variantes y estados del catálogo compartido. No se incluye en producción."
      />

      <Card title="Botones">
        <div className="row-inline row-wrap">
          <Button>Primario</Button>
          <Button variant="secondary">Secundario</Button>
          <Button variant="danger">Peligro</Button>
          <Button variant="ghost">Fantasma</Button>
          <Button size="sm">Pequeño</Button>
          <Button loading>Guardando…</Button>
          <Button disabled>Deshabilitado</Button>
        </div>
      </Card>

      <div className="grid-2">
        <Card title="Campos">
          <TextField id="cat-text" label="Texto" value={text} onChange={setText} hint="Máximo 40" />
          <TextField id="cat-error" label="Con error" value="" onChange={() => {}} error="Campo obligatorio" />
          <NumberField id="cat-number" label="Número" value={amount} onChange={setAmount} step={0.01} />
          <PasswordField id="cat-password" label="Contraseña" value={password} onChange={setPassword} />
          <Select
            id="cat-role"
            label="Rol"
            value={role}
            onChange={setRole}
            options={[
              { value: 'CASHIER', label: 'Cajero' },
              { value: 'ADMIN', label: 'Administrador' },
            ]}
          />
          <SearchField id="cat-search" label="Buscar" value="" onChange={() => {}} placeholder="Buscar…" />
        </Card>

        <Card title="Estados y avisos">
          <div className="row-inline row-wrap">
            <StatusBadge tone="ok">Activo</StatusBadge>
            <StatusBadge tone="off">Inactivo</StatusBadge>
            <StatusBadge tone="warn">Stock bajo</StatusBadge>
            <StatusBadge tone="gold">Administrador</StatusBadge>
            <StatusBadge tone="soft">Cajero</StatusBadge>
          </div>
          <Alert tone="error">Error de red</Alert>
          <Alert tone="info">Información</Alert>
          <Alert tone="success">Operación completada</Alert>
          <p className="muted"><Spinner /> Cargando…</p>
        </Card>
      </div>

      <section className="kpis">
        <StatCard label="Ventas" value="$ 24.000,00" />
        <StatCard label="Ticket promedio" value="$ 12.000,00" />
        <StatCard label="Stock bajo" value="2" tone="warn" />
      </section>

      <div className="grid-2">
        <Card title="Tabla y paginación">
          <DataTable columns={columns} rows={demoRows} />
          <Pagination page={1} totalPages={3} onChange={() => {}} />
        </Card>

        <Card title="Gráfico">
          <ChartPanel
            title="Serie de ejemplo"
            points={[
              { label: '01', value: 4 },
              { label: '02', value: 8 },
              { label: '03', value: 3 },
              { label: '04', value: 10 },
            ]}
          />
        </Card>
      </div>

      <Card title="Superposiciones">
        <div className="row-inline row-wrap">
          <Button onClick={() => setDialog(true)}>Abrir diálogo</Button>
          <Button variant="danger" onClick={() => setConfirm(true)}>Confirmar acción</Button>
        </div>
        <EmptyState title="Estado vacío" description="Así se ve una lista sin datos." />
      </Card>

      {dialog && (
        <Dialog
          title="Diálogo de ejemplo"
          onClose={() => setDialog(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialog(false)}>Cancelar</Button>
              <Button onClick={() => setDialog(false)}>Aceptar</Button>
            </>
          }
        >
          <TextField id="cat-dialog" label="Nombre" value={text} onChange={setText} />
        </Dialog>
      )}

      {confirm && (
        <ConfirmDialog
          title="Confirmar"
          message="¿Deseas continuar con la acción de ejemplo?"
          confirmLabel="Continuar"
          onConfirm={() => setConfirm(false)}
          onClose={() => setConfirm(false)}
        />
      )}
    </div>
  );
}
