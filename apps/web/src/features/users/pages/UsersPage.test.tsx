import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../../../shared/api/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  resetPassword: vi.fn(),
  deactivate: vi.fn(),
}));

vi.mock('../api', () => ({
  usersApi: {
    list: mocks.list,
    create: mocks.create,
    update: mocks.update,
    resetPassword: mocks.resetPassword,
    deactivate: mocks.deactivate,
  },
}));

import { UsersPage } from './UsersPage';
import { ToastProvider } from '../../../shared/ui';
import type { AuthUser, UserItem } from '../../../shared/types';

const admin: AuthUser = { id: 'u1', email: 'admin@cuntienda.local', fullName: 'Administrador', role: 'ADMIN' };

const adminRow: UserItem = {
  id: 'u1',
  email: 'admin@cuntienda.local',
  fullName: 'Administrador',
  role: 'ADMIN',
  isActive: true,
  createdAt: '2026-12-09T20:00:00.000Z',
  updatedAt: '2026-12-09T20:00:00.000Z',
};

const cashierRow: UserItem = {
  id: 'u2',
  email: 'caja@cuntienda.local',
  fullName: 'Cajera Uno',
  role: 'CASHIER',
  isActive: true,
  createdAt: '2026-12-09T20:00:00.000Z',
  updatedAt: '2026-12-09T20:00:00.000Z',
};

function renderPage(): void {
  render(
    <ToastProvider>
      <UsersPage user={admin} />
    </ToastProvider>,
  );
}

describe('UsersPage', () => {
  beforeEach(() => {
    mocks.list.mockReset();
    mocks.create.mockReset();
    mocks.update.mockReset();
    mocks.resetPassword.mockReset();
    mocks.deactivate.mockReset();
  });

  it('lista usuarios con rol y estado', async () => {
    mocks.list.mockResolvedValue({
      data: [adminRow, cashierRow],
      meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
    });

    renderPage();

    expect(await screen.findByText('Cajera Uno')).toBeInTheDocument();
    expect(screen.getByText('caja@cuntienda.local')).toBeInTheDocument();
    expect(screen.getAllByText('Cajero').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Activo').length).toBeGreaterThan(0);
  });

  it('no permite desactivar tu propia cuenta desde la tabla', async () => {
    mocks.list.mockResolvedValue({
      data: [adminRow],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();
    await screen.findByText('admin@cuntienda.local');

    expect(screen.queryByRole('button', { name: /desactivar/i })).not.toBeInTheDocument();
  });

  it('valida correo y contraseña antes de crear', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });

    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }));
    await user.click(screen.getByRole('button', { name: /^crear$/i }));

    expect(await screen.findByText('El correo es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('La contraseña es obligatoria.')).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('muestra el avance y conserva espacios en la contraseña inicial', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });

    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }));

    const password = screen.getByLabelText(/^Contraseña inicial/);
    expect(screen.getByText(/Longitud: 0\/8; faltan 8 caracteres/)).toBeInTheDocument();

    await user.type(password, 'Clave con espacios! 2026');

    expect(password).toHaveValue('Clave con espacios! 2026');
    const progress = screen.getByText(/Longitud: 24\/8; cumplido\./);
    expect(progress).toHaveAttribute('aria-live', 'polite');
  });

  it('bloquea la creación si la clave nueva todavía no alcanza el mínimo', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });

    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }));
    await user.type(screen.getByLabelText(/^Nombre completo/), 'Cajera de prueba');
    await user.type(screen.getByLabelText(/^Correo/), 'cajera@example.test');
    await user.type(screen.getByLabelText(/^Contraseña inicial/), '1234567');
    await user.click(screen.getByRole('button', { name: 'Crear' }));

    expect(await screen.findByText(/al menos 8 caracteres/)).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });
});


function usersResponse(data: UserItem[] = []) {
  return { data, meta: { page: 1, limit: 20, total: data.length, totalPages: 1 } };
}

describe('UsersPage - escenarios de administración', () => {
  beforeEach(() => {
    mocks.list.mockReset();
    mocks.create.mockReset();
    mocks.update.mockReset();
    mocks.resetPassword.mockReset();
    mocks.deactivate.mockReset();
  });

  it.each([
    { failure: new ApiError(503, 'Servicio de usuarios no disponible.'), message: 'Servicio de usuarios no disponible.' },
    { failure: new Error('offline'), message: 'No se pudieron cargar los usuarios' },
  ])('muestra el error de carga: $message', async ({ failure, message }) => {
    mocks.list.mockRejectedValue(failure);
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('aplica búsqueda recortada y filtro de rol en la consulta', async () => {
    mocks.list.mockResolvedValue(usersResponse([]));
    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByRole('searchbox', { name: 'Buscar usuario' }), ' caja ');
    await waitFor(() => {
      expect(mocks.list).toHaveBeenCalledWith({ page: 1, limit: 20, search: 'caja', role: undefined });
    });

    await user.selectOptions(screen.getByLabelText('Rol'), 'CASHIER');
    await waitFor(() => {
      expect(mocks.list).toHaveBeenCalledWith({ page: 1, limit: 20, search: 'caja', role: 'CASHIER' });
    });
  });

  it('crea una cuenta válida, conserva la contraseña y recarga la lista', async () => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    mocks.create.mockResolvedValue(cashierRow);
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }));
    const dialog = screen.getByRole('dialog', { name: 'Nuevo usuario' });
    await user.type(within(dialog).getByLabelText(/^Nombre completo/), 'Ana Gómez');
    await user.type(within(dialog).getByLabelText(/^Correo/), 'ANA@example.test');
    await user.type(within(dialog).getByLabelText(/^Contraseña inicial/), 'Clave segura! 2026');
    await user.selectOptions(within(dialog).getByLabelText('Rol'), 'ADMIN');
    await user.click(within(dialog).getByRole('button', { name: 'Crear' }));

    await waitFor(() => {
      expect(mocks.create).toHaveBeenCalledWith({
        fullName: 'Ana Gómez',
        email: 'ana@example.test',
        password: 'Clave segura! 2026',
        role: 'ADMIN',
      });
    });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Nuevo usuario' })).not.toBeInTheDocument());
    await waitFor(() => expect(mocks.list.mock.calls.filter(([query]) => query.limit === 20).length).toBeGreaterThan(1));
  });

  it('conserva el diálogo y muestra el rechazo de la API al crear', async () => {
    mocks.list.mockResolvedValue(usersResponse([]));
    mocks.create.mockRejectedValue(new ApiError(409, 'El correo ya está registrado.'));
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }));
    const dialog = screen.getByRole('dialog', { name: 'Nuevo usuario' });
    await user.type(within(dialog).getByLabelText(/^Nombre completo/), 'Ana Gómez');
    await user.type(within(dialog).getByLabelText(/^Correo/), 'ana@example.test');
    await user.type(within(dialog).getByLabelText(/^Contraseña inicial/), 'Clave segura! 2026');
    await user.click(within(dialog).getByRole('button', { name: 'Crear' }));

    expect(await within(dialog).findByText('El correo ya está registrado.')).toBeInTheDocument();
    expect(mocks.create).toHaveBeenCalledTimes(1);
  });

  it('edita nombre, rol y estado con el payload esperado', async () => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    mocks.update.mockResolvedValue(cashierRow);
    renderPage();
    const user = userEvent.setup();
    await screen.findByText('caja@cuntienda.local');
    await user.click(screen.getByRole('button', { name: 'Editar' }));

    const dialog = screen.getByRole('dialog', { name: 'Editar usuario' });
    const name = within(dialog).getByLabelText(/^Nombre completo/);
    await user.clear(name);
    await user.type(name, 'Cajera Actualizada');
    await user.selectOptions(within(dialog).getByLabelText('Rol'), 'ADMIN');
    await user.click(within(dialog).getByRole('checkbox', { name: 'Usuario activo' }));
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith('u2', {
        fullName: 'Cajera Actualizada', role: 'ADMIN', isActive: false,
      });
    });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar usuario' })).not.toBeInTheDocument());
  });

  it('muestra validación y error de API al editar sin cerrar el diálogo', async () => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    mocks.update.mockRejectedValue(new ApiError(409, 'No se pudo actualizar el usuario.'));
    renderPage();
    const user = userEvent.setup();
    await screen.findByText('caja@cuntienda.local');
    await user.click(screen.getByRole('button', { name: 'Editar' }));

    const dialog = screen.getByRole('dialog', { name: 'Editar usuario' });
    const name = within(dialog).getByLabelText(/^Nombre completo/);
    await user.clear(name);
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(await within(dialog).findByText('El nombre completo es obligatorio.')).toBeInTheDocument();
    expect(mocks.update).not.toHaveBeenCalled();

    await user.type(name, 'Nombre Corregido');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(await within(dialog).findByText('No se pudo actualizar el usuario.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Editar usuario' })).toBeInTheDocument();
  });

  it('rechaza una clave corta y restablece una válida conservando espacios', async () => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    mocks.resetPassword.mockResolvedValue(undefined);
    renderPage();
    const user = userEvent.setup();
    await screen.findByText('caja@cuntienda.local');
    await user.click(screen.getByRole('button', { name: 'Contraseña' }));

    const dialog = screen.getByRole('dialog', { name: 'Restablecer contraseña' });
    const password = within(dialog).getByLabelText(/^Nueva contraseña/);
    await user.type(password, 'corta');
    await user.click(within(dialog).getByRole('button', { name: 'Restablecer' }));
    expect(await within(dialog).findByText('La contraseña debe tener al menos 8 caracteres.')).toBeInTheDocument();
    expect(mocks.resetPassword).not.toHaveBeenCalled();

    await user.clear(password);
    await user.type(password, 'Clave segura! 2026');
    await user.click(within(dialog).getByRole('button', { name: 'Restablecer' }));
    await waitFor(() => expect(mocks.resetPassword).toHaveBeenCalledWith('u2', 'Clave segura! 2026'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Restablecer contraseña' })).not.toBeInTheDocument());
  });

  it('conserva el diálogo si falla el restablecimiento de contraseña', async () => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    mocks.resetPassword.mockRejectedValue(new ApiError(403, 'No se pudo restablecer la contraseña.'));
    renderPage();
    const user = userEvent.setup();
    await screen.findByText('caja@cuntienda.local');
    await user.click(screen.getByRole('button', { name: 'Contraseña' }));

    const dialog = screen.getByRole('dialog', { name: 'Restablecer contraseña' });
    await user.type(within(dialog).getByLabelText(/^Nueva contraseña/), 'Clave segura! 2026');
    await user.click(within(dialog).getByRole('button', { name: 'Restablecer' }));
    expect(await within(dialog).findByText('No se pudo restablecer la contraseña.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Restablecer contraseña' })).toBeInTheDocument();
  });

  it('desactiva tras confirmar, cierra el diálogo y recarga la lista', async () => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    mocks.deactivate.mockResolvedValue(undefined);
    renderPage();
    const user = userEvent.setup();
    await screen.findByText('caja@cuntienda.local');
    await user.click(screen.getByRole('button', { name: 'Desactivar' }));

    const dialog = screen.getByRole('dialog', { name: 'Desactivar usuario' });
    await user.click(within(dialog).getByRole('button', { name: 'Desactivar' }));
    await waitFor(() => expect(mocks.deactivate).toHaveBeenCalledWith('u2'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Desactivar usuario' })).not.toBeInTheDocument());
    await waitFor(() => expect(mocks.list.mock.calls.filter(([query]) => query.limit === 20).length).toBeGreaterThan(1));
  });

  it.each([
    { failure: new ApiError(409, 'No se puede desactivar ahora.'), message: 'No se puede desactivar ahora.' },
    { failure: new Error('offline'), message: 'No se pudo desactivar el usuario' },
  ])('muestra el fallo de desactivación y conserva la confirmación: $message', async ({ failure, message }) => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    mocks.deactivate.mockRejectedValue(failure);
    renderPage();
    const user = userEvent.setup();
    await screen.findByText('caja@cuntienda.local');
    await user.click(screen.getByRole('button', { name: 'Desactivar' }));

    const dialog = screen.getByRole('dialog', { name: 'Desactivar usuario' });
    await user.click(within(dialog).getByRole('button', { name: 'Desactivar' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Desactivar usuario' })).toBeInTheDocument();
  });

  it('cierra creación, edición, restablecimiento y confirmación al cancelar', async () => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    renderPage();
    const user = userEvent.setup();
    await screen.findByText('caja@cuntienda.local');

    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }));
    let dialog = screen.getByRole('dialog', { name: 'Nuevo usuario' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Nuevo usuario' })).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    dialog = screen.getByRole('dialog', { name: 'Editar usuario' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar usuario' })).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Contraseña' }));
    dialog = screen.getByRole('dialog', { name: 'Restablecer contraseña' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Restablecer contraseña' })).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Desactivar' }));
    dialog = screen.getByRole('dialog', { name: 'Desactivar usuario' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Desactivar usuario' })).not.toBeInTheDocument());
    expect(mocks.deactivate).not.toHaveBeenCalled();
  });

  it('muestra el estado vacío y no ofrece desactivar una cuenta inactiva', async () => {
    const inactiveUser = { ...cashierRow, id: 'u3', fullName: 'Cajera Inactiva', isActive: false };
    mocks.list.mockResolvedValue(usersResponse([inactiveUser]));
    const { unmount } = render(
      <ToastProvider><UsersPage user={admin} /></ToastProvider>,
    );
    expect(await screen.findByText('Inactivo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument();

    unmount();
    mocks.list.mockResolvedValue(usersResponse([]));
    renderPage();
    expect(await screen.findByText('Sin usuarios')).toBeInTheDocument();
  });

  it('muestra la nota y deshabilita el estado al editar la cuenta propia', async () => {
    mocks.list.mockResolvedValue(usersResponse([adminRow]));
    renderPage();
    const user = userEvent.setup();

    await screen.findByText('admin@cuntienda.local');
    await user.click(screen.getByRole('button', { name: 'Editar' }));

    const dialog = screen.getByRole('dialog', { name: 'Editar usuario' });
    expect(within(dialog).getByText('No puedes desactivar tu propia cuenta.')).toBeInTheDocument();
    expect(within(dialog).getByRole('checkbox', { name: 'Usuario activo' })).toBeDisabled();
  });

  it('usa una página cuando la API reporta cero páginas', async () => {
    mocks.list.mockResolvedValue({
      data: [cashierRow],
      meta: { page: 1, limit: 20, total: 1, totalPages: 0 },
    });

    renderPage();

    expect(await screen.findByText('caja@cuntienda.local')).toBeInTheDocument();
    expect(screen.getByText(/Página 1 de 1/)).toBeInTheDocument();
  });

  it('usa el mensaje general si crear falla con un error no HTTP', async () => {
    mocks.list.mockResolvedValue(usersResponse([]));
    mocks.create.mockRejectedValue(new Error('caída'));
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /nuevo usuario/i }));
    const dialog = screen.getByRole('dialog', { name: 'Nuevo usuario' });
    await user.type(within(dialog).getByLabelText(/^Nombre completo/), 'Ana Gómez');
    await user.type(within(dialog).getByLabelText(/^Correo/), 'ana@example.test');
    await user.type(within(dialog).getByLabelText(/^Contraseña inicial/), 'Clave segura! 2026');
    await user.click(within(dialog).getByRole('button', { name: 'Crear' }));

    expect(await within(dialog).findByText('No se pudo crear el usuario')).toBeInTheDocument();
  });

  it('usa el mensaje general si editar falla con un error no HTTP', async () => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    mocks.update.mockRejectedValue(new Error('caída'));
    renderPage();
    const user = userEvent.setup();

    await screen.findByText('caja@cuntienda.local');
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar usuario' });
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(await within(dialog).findByText('No se pudo actualizar el usuario')).toBeInTheDocument();
  });

  it('usa el mensaje general si restablecer falla con un error no HTTP', async () => {
    mocks.list.mockResolvedValue(usersResponse([cashierRow]));
    mocks.resetPassword.mockRejectedValue(new Error('caída'));
    renderPage();
    const user = userEvent.setup();

    await screen.findByText('caja@cuntienda.local');
    await user.click(screen.getByRole('button', { name: 'Contraseña' }));
    const dialog = screen.getByRole('dialog', { name: 'Restablecer contraseña' });
    await user.type(within(dialog).getByLabelText(/^Nueva contraseña/), 'Clave segura! 2026');
    await user.click(within(dialog).getByRole('button', { name: 'Restablecer' }));

    expect(await within(dialog).findByText('No se pudo restablecer la contraseña')).toBeInTheDocument();
  });

  it('omite las actualizaciones si el panel se desmonta durante la carga', async () => {
    let resolveList!: (value: ReturnType<typeof usersResponse>) => void;
    mocks.list.mockReturnValue(
      new Promise((resolve) => {
        resolveList = resolve;
      }),
    );

    const { unmount } = render(
      <ToastProvider>
        <UsersPage user={admin} />
      </ToastProvider>,
    );
    unmount();

    await act(async () => {
      resolveList(usersResponse([cashierRow]));
    });

    expect(mocks.list).toHaveBeenCalledTimes(2);
  });

  it('ignora los fallos de carga si el panel se desmonta antes', async () => {
    let rejectList!: (reason?: unknown) => void;
    mocks.list.mockReturnValue(
      new Promise((_resolve, fail) => {
        rejectList = fail;
      }),
    );

    const { unmount } = render(
      <ToastProvider>
        <UsersPage user={admin} />
      </ToastProvider>,
    );
    unmount();

    await act(async () => {
      rejectList(new Error('caída'));
    });

    expect(mocks.list).toHaveBeenCalledTimes(2);
  });
});
