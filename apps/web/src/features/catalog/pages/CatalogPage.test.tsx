import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CatalogPage } from './CatalogPage';

describe('CatalogPage - catálogo visual de componentes', () => {
  it('presenta las variantes de interfaz, avisos, tabla, gráfico y estado vacío', () => {
    render(<CatalogPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Catálogo de componentes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Botones' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Campos' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Estados y avisos' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tabla y paginación' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Gráfico' })).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Primario' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Secundario' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Peligro' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fantasma' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deshabilitado' })).toBeDisabled();

    expect(screen.getByText('Campo obligatorio')).toBeInTheDocument();
    expect(screen.getByText('Error de red')).toBeInTheDocument();
    expect(screen.getByText('Operación completada')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Serie de ejemplo' })).toBeInTheDocument();
    expect(screen.getByText('Estado vacío')).toBeInTheDocument();
    expect(screen.getAllByText('Activo')).toHaveLength(2);
    expect(screen.getAllByText('Stock bajo')).toHaveLength(3);

    const table = screen.getByRole('table');
    expect(within(table).getByText('Inactivo')).toBeInTheDocument();
    expect(within(table).getByText('3')).toBeInTheDocument();
  });

  it('actualiza los campos controlados de texto, número, contraseña y rol', () => {
    render(<CatalogPage />);

    const text = screen.getByLabelText('Texto');
    const amount = screen.getByLabelText('Número');
    const password = screen.getByLabelText('Contraseña');
    const role = screen.getByLabelText('Rol');

    fireEvent.change(text, { target: { value: 'Producto de muestra' } });
    fireEvent.change(amount, { target: { value: '25' } });
    fireEvent.change(password, { target: { value: 'ClaveDemo!8' } });
    fireEvent.change(role, { target: { value: 'ADMIN' } });

    expect(text).toHaveValue('Producto de muestra');
    expect(amount).toHaveValue('25');
    expect(password).toHaveValue('ClaveDemo!8');
    expect(role).toHaveValue('ADMIN');
  });

  it('abre el diálogo y lo cierra al cancelar o aceptar', () => {
    render(<CatalogPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir diálogo' }));
    let dialog = screen.getByRole('dialog', { name: 'Diálogo de ejemplo' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog', { name: 'Diálogo de ejemplo' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Abrir diálogo' }));
    dialog = screen.getByRole('dialog', { name: 'Diálogo de ejemplo' });
    fireEvent.change(within(dialog).getByLabelText('Nombre'), { target: { value: 'Nombre actualizado' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Aceptar' }));

    expect(screen.queryByRole('dialog', { name: 'Diálogo de ejemplo' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Texto')).toHaveValue('Nombre actualizado');
  });

  it('cierra la confirmación al cancelar o continuar', () => {
    render(<CatalogPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar acción' }));
    let dialog = screen.getByRole('dialog', { name: 'Confirmar' });
    expect(within(dialog).getByText('¿Deseas continuar con la acción de ejemplo?')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog', { name: 'Confirmar' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar acción' }));
    dialog = screen.getByRole('dialog', { name: 'Confirmar' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Continuar' }));
    expect(screen.queryByRole('dialog', { name: 'Confirmar' })).not.toBeInTheDocument();
  });

  it('cierra el diálogo con Escape o al pulsar el fondo', () => {
    render(<CatalogPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir diálogo' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Diálogo de ejemplo' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Abrir diálogo' }));
    const backdrop = screen.getByRole('presentation');
    fireEvent.mouseDown(backdrop);
    expect(screen.queryByRole('dialog', { name: 'Diálogo de ejemplo' })).not.toBeInTheDocument();
  });

  it('atiende los campos sin control y la paginación de ejemplo', () => {
    render(<CatalogPage />);

    fireEvent.change(screen.getByLabelText('Con error'), { target: { value: 'texto' } });
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'café' } });
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByLabelText('Con error')).toHaveValue('');
    expect(screen.getByLabelText('Buscar')).toHaveValue('');
  });
});
