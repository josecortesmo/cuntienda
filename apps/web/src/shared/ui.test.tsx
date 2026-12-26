import { fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  Card,
  ChartPanel,
  DataTable,
  Dialog,
  EmptyState,
  ErrorState,
  Icon,
  Pagination,
  PasswordField,
  Select,
  StatCard,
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

  it('solicita la página anterior y la siguiente cuando están habilitadas', () => {
    const onChange = vi.fn();
    render(<Pagination page={2} totalPages={3} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /anterior/i }));
    expect(onChange).toHaveBeenCalledWith(1);
    fireEvent.click(screen.getByRole('button', { name: /siguiente/i }));
    expect(onChange).toHaveBeenCalledWith(3);
  });
});

describe('DataTable - columnas opcionales', () => {
  type Row = { id: string; name: string };

  it('aplica alineación a la derecha y oculta una columna en móvil', () => {
    const columns: Array<DataColumn<Row>> = [
      { key: 'name', header: 'Nombre', hideOnMobile: true, render: (row) => row.name },
      { key: 'id', header: 'ID', align: 'right', render: (row) => row.id },
    ];
    const { container } = render(<DataTable columns={columns} rows={[{ id: '1', name: 'Café' }]} />);

    expect(container.querySelector('th.hide-mobile')).toHaveClass('hide-mobile');
    expect(container.querySelectorAll('th.num')).toHaveLength(1);
    expect(container.querySelectorAll('td.num')).toHaveLength(1);
    expect(container.querySelectorAll('td[data-label="Nombre"]')).toHaveLength(1);
  });

  it('no agrega clases cuando la columna no tiene opciones', () => {
    const columns: Array<DataColumn<Row>> = [
      { key: 'name', header: 'Nombre', render: (row) => row.name },
    ];
    const { container } = render(<DataTable columns={columns} rows={[{ id: '1', name: 'Café' }]} />);

    expect(container.querySelector('th')).not.toHaveClass('num');
    expect(container.querySelector('th')).not.toHaveClass('hide-mobile');
  });
});

describe('StatusBadge', () => {
  it('muestra texto además del color', () => {
    render(<StatusBadge tone="ok">Activo</StatusBadge>);
    expect(screen.getByText('Activo')).toBeInTheDocument();
  });
});

describe('EmptyState y ErrorState', () => {
  it('muestra descripción opcional del estado vacío', () => {
    render(<EmptyState title="Sin datos" description="Aún no hay registros" />);
    expect(screen.getByText('Sin datos')).toBeInTheDocument();
    expect(screen.getByText('Aún no hay registros')).toBeInTheDocument();
  });

  it('omite la descripción cuando no se envía', () => {
    const { container } = render(<EmptyState title="Sin datos" />);
    expect(container.querySelector('.empty-text')).toBeNull();
  });

  it('muestra el botón Reintentar y lo conecta al callback', () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Falló la carga" onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Falló la carga');
    fireEvent.click(screen.getByRole('button', { name: /reintentar/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('no muestra el botón Reintentar si no hay callback', () => {
    render(<ErrorState message="Falló la carga" />);
    expect(screen.queryByRole('button', { name: /reintentar/i })).toBeNull();
  });
});

describe('PasswordField', () => {
  function PasswordDemo(): ReactElement {
    const [value, setValue] = useState('');
    return <PasswordField id="clave" label="Contraseña" value={value} onChange={setValue} />;
  }

  it('alterna la visibilidad con el botón de icono dentro del campo', () => {
    render(<PasswordDemo />);

    const input = screen.getByLabelText('Contraseña');
    expect(input).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(input).toHaveAttribute('type', 'password');
  });
});

describe('Card, StatCard y ChartPanel', () => {
  it('usa solo la clase base cuando Card no recibe className', () => {
    const { container } = render(<Card><p>Contenido</p></Card>);
    expect(container.querySelector('section')?.className).toBe('card');
    expect(container.querySelector('.card-head')).toBeNull();
  });

  it('agrega la clase extra cuando se envía', () => {
    const { container } = render(<Card className="extra"><p>Contenido</p></Card>);
    expect(container.querySelector('section')).toHaveClass('card extra');
  });

  it('muestra StatCard sin pista', () => {
    const { container } = render(<StatCard label="Tickets" value="3" />);
    expect(screen.getByText('Tickets')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(container.querySelector('.kpi .muted')).toBeNull();
  });

  it('muestra la pista cuando StatCard la recibe', () => {
    render(<StatCard label="Tickets" value="3" hint="Últimos 30 días" />);
    expect(screen.getByText('Últimos 30 días')).toBeInTheDocument();
  });

  it('dibuja el gráfico con etiquetas de eje y formato por defecto', () => {
    render(<ChartPanel title="Ventas" points={[{ label: '01-01', value: 2 }]} />);

    expect(screen.getByRole('img', { name: 'Ventas' })).toBeInTheDocument();
    expect(
      screen.getByText((_, element) => element?.tagName === 'LI' && element.textContent === '01-01: 2'),
    ).toBeInTheDocument();
  });

  it('muestra el estado vacío del gráfico sin puntos', () => {
    render(<ChartPanel title="Vacío" points={[]} />);
    expect(screen.getByText('Aún no hay datos')).toBeInTheDocument();
  });
});

describe('DataTable y Select', () => {
  it('respeta un estado vacío personalizado', () => {
    type Row = { id: string; name: string };
    const columns: Array<DataColumn<Row>> = [{ key: 'name', header: 'Nombre', render: (row) => row.name }];

    render(<DataTable columns={columns} rows={[]} empty={<p>Vacío propio</p>} />);

    expect(screen.getByText('Vacío propio')).toBeInTheDocument();
    expect(screen.queryByText('Sin resultados')).toBeNull();
  });

  it('usa el estado vacío por defecto cuando no recibe uno', () => {
    type Row = { id: string; name: string };
    const columns: Array<DataColumn<Row>> = [{ key: 'name', header: 'Nombre', render: (row) => row.name }];

    render(<DataTable columns={columns} rows={[]} />);

    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
  });

  it('marca el Select con error de accesibilidad', () => {
    render(
      <Select
        id="rol"
        label="Rol"
        value="CASHIER"
        onChange={() => {}}
        options={[{ value: 'CASHIER', label: 'Cajero' }]}
        error="Rol inválido"
      />,
    );

    expect(screen.getByLabelText('Rol')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Rol inválido')).toBeInTheDocument();
  });
});

describe('Icon', () => {
  it('renderiza el icono del pack con tamaño por defecto', () => {
    const { container } = render(<Icon name="close" />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveClass('icon');
    expect(svg).toHaveAttribute('width', '18');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('aplica tamaño, trazo y clase personalizados', () => {
    const { container } = render(<Icon name="add" size={16} strokeWidth={2} className="extra" />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('width', '16');
    expect(svg).toHaveAttribute('stroke-width', '2');
    expect(svg).toHaveClass('icon', 'extra');
  });
});
