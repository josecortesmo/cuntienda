import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../shared/api/http';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  deactivate: vi.fn(),
}));

vi.mock('../api', () => ({
  productsApi: {
    list: mocks.list,
    create: mocks.create,
    update: mocks.update,
    deactivate: mocks.deactivate,
  },
}));

import { ProductsPage } from './ProductsPage';
import { ToastProvider } from '../../../shared/ui';
import type { AuthUser, Product } from '../../../shared/types';

const admin: AuthUser = { id: 'u1', email: 'admin@cuntienda.local', fullName: 'Administrador', role: 'ADMIN' };

const product: Product = {
  id: 'p1',
  sku: 'CAF-500',
  name: 'Café molido 500 g',
  cost: '8000.00',
  price: '12000.00',
  stock: 28,
  minStock: 5,
  isActive: true,
  lowStock: false,
  createdAt: '2026-12-09T20:00:00.000Z',
  updatedAt: '2026-12-09T20:00:00.000Z',
};

function renderPage(user: AuthUser = admin): ReturnType<typeof render> {
  return render(
    <ToastProvider>
      <ProductsPage user={user} />
    </ToastProvider>,
  );
}

describe('ProductsPage', () => {
  beforeEach(() => {
    mocks.list.mockReset();
    mocks.create.mockReset();
    mocks.update.mockReset();
    mocks.deactivate.mockReset();
  });

  it('lista productos con precio formateado y estado', async () => {
    mocks.list.mockResolvedValue({
      data: [product],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();

    expect(await screen.findByText('Café molido 500 g')).toBeInTheDocument();
    expect(screen.getByText(/12\.000/)).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('1 producto registrado.')).toBeInTheDocument();
  });

  it('valida el formulario de alta antes de llamar a la API', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });

    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /nuevo producto/i }));
    await user.click(screen.getByRole('button', { name: /guardar/i }));

    expect(await screen.findByText('El SKU es obligatorio.')).toBeInTheDocument();
    expect(screen.getByText('El nombre es obligatorio.')).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('muestra badge de stock bajo', async () => {
    mocks.list.mockResolvedValue({
      data: [{ ...product, stock: 2, lowStock: true }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();
    expect(await screen.findByText('2')).toBeInTheDocument();
  });

  it('muestra stock agotado en 0 con estado de alerta', async () => {
    mocks.list.mockResolvedValue({
      data: [{ ...product, stock: 0, lowStock: true }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();
    expect(await screen.findByText('0 · Agotado')).toBeInTheDocument();
  });

  it('permite reactivar un producto inactivo', async () => {
    mocks.list.mockResolvedValue({
      data: [{ ...product, isActive: false }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.update.mockResolvedValue({ ...product, isActive: true });

    renderPage();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Reactivar' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Reactivar' }));

    expect(mocks.update).toHaveBeenCalledWith('p1', { isActive: true });
  });
  it('muestra el estado vacío del administrador y oculta acciones al cajero', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });

    const { unmount } = renderPage();
    expect(await screen.findByText('Crea tu primer producto para empezar.')).toBeInTheDocument();
    unmount();

    mocks.list.mockResolvedValue({
      data: [product],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    renderPage({ ...admin, role: 'CASHIER' });
    expect(await screen.findByText(product.name)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /nuevo producto/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reactivar' })).not.toBeInTheDocument();
  });

  it('envía al listado los filtros de estado, stock bajo y búsqueda', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });

    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: /solo stock bajo/i }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Estado' }), 'inactive');

    await waitFor(() => {
      expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ isActive: false, lowStock: true }));
    });

    await user.type(screen.getByRole('searchbox', { name: 'Buscar producto' }), 'cafe');
    await waitFor(() => {
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'cafe', isActive: false, lowStock: true }),
      );
    }, { timeout: 2000 });

    await user.selectOptions(screen.getByRole('combobox', { name: 'Estado' }), 'all');
    await waitFor(() => {
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'cafe', isActive: undefined, lowStock: true }),
      );
    });
  });

  it('crea un producto válido y vuelve a cargar el listado', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });
    mocks.create.mockResolvedValue(product);

    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /nuevo producto/i }));
    await user.type(screen.getByLabelText(/SKU/), 'CAF-500');
    await user.type(screen.getByLabelText(/Nombre/), 'Café molido 500 g');
    await user.type(screen.getByLabelText(/Costo/), '8000');
    await user.type(screen.getByLabelText(/Precio/), '12000');
    await user.type(screen.getByLabelText(/^Stock(?! mínimo)/), '28');
    await user.type(screen.getByLabelText(/Stock mínimo/), '5');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
        sku: 'CAF-500',
        cost: 8000,
        price: 12000,
        stock: 28,
        minStock: 5,
      }));
    });
    await waitFor(() => expect(mocks.list.mock.calls.length).toBeGreaterThan(1));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('edita un producto existente y persiste los campos modificados', async () => {
    mocks.list.mockResolvedValue({
      data: [product],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.update.mockResolvedValue({ ...product, price: '14500.00' });

    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar producto' });
    expect(within(dialog).getByLabelText(/Nombre/)).toHaveValue(product.name);
    const price = within(dialog).getByLabelText(/Precio/);
    await user.clear(price);
    await user.type(price, '14500');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith('p1', expect.objectContaining({ price: 14500 }));
    });
    expect(screen.queryByRole('dialog', { name: 'Editar producto' })).not.toBeInTheDocument();
  });

  it('muestra el error de API al guardar y conserva el formulario abierto', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });
    mocks.create.mockRejectedValue(new ApiError(409, 'El SKU ya está registrado.'));

    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /nuevo producto/i }));
    await user.type(screen.getByLabelText(/SKU/), 'CAF-500');
    await user.type(screen.getByLabelText(/Nombre/), 'Café molido 500 g');
    await user.type(screen.getByLabelText(/Costo/), '8000');
    await user.type(screen.getByLabelText(/Precio/), '12000');
    await user.type(screen.getByLabelText(/^Stock(?! mínimo)/), '28');
    await user.type(screen.getByLabelText(/Stock mínimo/), '5');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('El SKU ya está registrado.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Nuevo producto' })).toBeInTheDocument();
  });

  it('muestra una alerta cuando falla la carga del listado', async () => {
    mocks.list.mockRejectedValue(new ApiError(503, 'Servicio temporalmente no disponible.'));

    renderPage();

    expect(await screen.findByText('Servicio temporalmente no disponible.')).toBeInTheDocument();
    expect(screen.queryByText('Cargando productos…')).not.toBeInTheDocument();
  });

  it('usa el mensaje general cuando la carga falla con un error no HTTP', async () => {
    mocks.list.mockRejectedValue(new Error('Error de red'));

    renderPage();

    expect(await screen.findByText('No se pudieron cargar los productos')).toBeInTheDocument();
  });

  it('desactiva un producto tras confirmar el diálogo', async () => {
    mocks.list.mockResolvedValue({
      data: [product],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.deactivate.mockResolvedValue(undefined);

    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Desactivar' }));
    const dialog = screen.getByRole('dialog', { name: 'Desactivar producto' });
    expect(within(dialog).getByText(/Café molido 500 g/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Desactivar' }));

    await waitFor(() => expect(mocks.deactivate).toHaveBeenCalledWith('p1'));
    expect(screen.queryByRole('dialog', { name: 'Desactivar producto' })).not.toBeInTheDocument();
  });

  it('mantiene el diálogo de desactivación y muestra el error de API', async () => {
    mocks.list.mockResolvedValue({
      data: [product],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.deactivate.mockRejectedValue(new ApiError(409, 'No se puede desactivar este producto.'));

    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Desactivar' }));
    const dialog = screen.getByRole('dialog', { name: 'Desactivar producto' });
    await user.click(within(dialog).getByRole('button', { name: 'Desactivar' }));

    expect(await screen.findByText('No se puede desactivar este producto.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Desactivar producto' })).toBeInTheDocument();
  });

  it('usa el mensaje general si desactivar falla con un error no HTTP', async () => {
    mocks.list.mockResolvedValue({
      data: [product],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.deactivate.mockRejectedValue(new Error('caída'));

    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Desactivar' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Desactivar producto' })).getByRole('button', { name: 'Desactivar' }));

    expect(await screen.findByText('No se pudo desactivar')).toBeInTheDocument();
  });

  it('cierra el diálogo de desactivación sin llamar a la API', async () => {
    mocks.list.mockResolvedValue({
      data: [product],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Desactivar' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Desactivar producto' })).getByRole('button', { name: 'Cancelar' }));

    expect(mocks.deactivate).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Desactivar producto' })).not.toBeInTheDocument();
  });

  it('mantiene el diálogo de reactivación y muestra el error de API', async () => {
    mocks.list.mockResolvedValue({
      data: [{ ...product, isActive: false }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.update.mockRejectedValue(new ApiError(409, 'No se puede reactivar.'));

    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Reactivar' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Reactivar producto' })).getByRole('button', { name: 'Reactivar' }));

    expect(await screen.findByText('No se puede reactivar.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Reactivar producto' })).toBeInTheDocument();
  });

  it('usa el mensaje general si reactivar falla con un error no HTTP', async () => {
    mocks.list.mockResolvedValue({
      data: [{ ...product, isActive: false }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    mocks.update.mockRejectedValue(new Error('caída'));

    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Reactivar' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Reactivar producto' })).getByRole('button', { name: 'Reactivar' }));

    expect(await screen.findByText('No se pudo reactivar')).toBeInTheDocument();
  });

  it('cierra el diálogo de reactivación sin llamar a la API', async () => {
    mocks.list.mockResolvedValue({
      data: [{ ...product, isActive: false }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Reactivar' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Reactivar producto' })).getByRole('button', { name: 'Cancelar' }));

    expect(mocks.update).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Reactivar producto' })).not.toBeInTheDocument();
  });

  it('usa el mensaje general si guardar falla con un error no HTTP', async () => {
    mocks.list.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
    });
    mocks.create.mockRejectedValue(new Error('caída'));

    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /nuevo producto/i }));
    await user.type(screen.getByLabelText(/SKU/), 'CAF-500');
    await user.type(screen.getByLabelText(/Nombre/), 'Café molido 500 g');
    await user.type(screen.getByLabelText(/Costo/), '8000');
    await user.type(screen.getByLabelText(/Precio/), '12000');
    await user.type(screen.getByLabelText(/^Stock(?! mínimo)/), '28');
    await user.type(screen.getByLabelText(/Stock mínimo/), '5');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('No se pudo guardar el producto')).toBeInTheDocument();
  });

  it('omite la actualización del listado si el panel se desmonta durante la carga', async () => {
    let resolveList!: (value: {
      data: Product[];
      meta: { page: number; limit: number; total: number; totalPages: number };
    }) => void;
    mocks.list.mockReturnValue(new Promise((resolve) => { resolveList = resolve; }));

    const { unmount } = renderPage();
    unmount();

    await act(async () => {
      resolveList({ data: [product], meta: { page: 1, limit: 20, total: 1, totalPages: 1 } });
    });

    expect(mocks.list).toHaveBeenCalledTimes(1);
  });

  it('ignora un fallo de carga si el panel se desmonta antes', async () => {
    let rejectList!: (reason?: unknown) => void;
    mocks.list.mockReturnValue(new Promise((_resolve, fail) => { rejectList = fail; }));

    const { unmount } = renderPage();
    unmount();

    await act(async () => {
      rejectList(new ApiError(503, 'Sin servicio'));
    });

    expect(mocks.list).toHaveBeenCalledTimes(1);
  });

});
