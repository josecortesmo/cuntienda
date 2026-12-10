import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  DataTable,
  Dialog,
  Pagination,
  StatusBadge,
  type DataColumn,
} from './ui';

describe('Button', () => {
  it('bloquea la acción mientras carga', () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Guardar
      </Button>,
    );
    const button = screen.getByRole('button', { name: /guardar/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('ejecuta la acción cuando está habilitado', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Registrar</Button>);
    fireEvent.click(screen.getByRole('button', { name: /registrar/i }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('DataTable', () => {
  type Row = { id: string; name: string };

  const columns: Array<DataColumn<Row>> = [
    { key: 'name', header: 'Nombre', render: (row) => row.name },
  ];

  it('muestra el estado vacío', () => {
    render(<DataTable columns={columns} rows={[]} empty={<span>Sin productos</span>} />);
    expect(screen.getByText('Sin productos')).toBeInTheDocument();
  });

  it('renderiza filas y acciones', () => {
    render(
      <DataTable
        columns={columns}
        rows={[{ id: '1', name: 'Café' }]}
        actions={(row) => <button type="button">Editar {row.name}</button>}
      />,
    );
    expect(screen.getByText('Café')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /editar café/i })).toBeInTheDocument();
  });
});

describe('Dialog', () => {
  it('cierra con Escape', () => {
    const onClose = vi.fn();
    render(
      <Dialog title="Confirmar" onClose={onClose}>
        <p>Contenido</p>
      </Dialog>,
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('enfoca el primer campo y no lo pierde al re-renderizar', () => {
    const { rerender } = render(
      <Dialog title="Formulario" onClose={() => {}}>
        <input aria-label="nombre" />
      </Dialog>,
    );
    const input = screen.getByLabelText('nombre');
    expect(input).toHaveFocus();

    rerender(
      <Dialog title="Formulario" onClose={() => {}}>
        <input aria-label="nombre" />
      </Dialog>,
    );
    expect(input).toHaveFocus();
  });
});

describe('Pagination', () => {
  it('deshabilita los extremos', () => {
    render(<Pagination page={1} totalPages={1} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: /anterior/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /siguiente/i })).toBeDisabled();
  });
});

describe('StatusBadge', () => {
  it('muestra texto además del color', () => {
    render(<StatusBadge tone="ok">Activo</StatusBadge>);
    expect(screen.getByText('Activo')).toBeInTheDocument();
  });
});
