import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const hookMocks = vi.hoisted(() => ({
  useProductSearch: vi.fn(),
  useSalesHistory: vi.fn(),
  useRefunds: vi.fn(),
}));

vi.mock('../hooks/useProductSearch', () => ({ useProductSearch: hookMocks.useProductSearch }));
vi.mock('../hooks/useSalesHistory', () => ({ useSalesHistory: hookMocks.useSalesHistory }));
vi.mock('../hooks/useRefunds', () => ({ useRefunds: hookMocks.useRefunds }));

import { SalesPage } from './SalesPage';
import { salesApi } from '../api';
import { ApiError } from '../../../shared/api/http';
import { ToastProvider } from '../../../shared/ui';
import type { AuthUser, Indicators, Product, Sale, SaleListItem } from '../../../shared/types';

const ADMIN: AuthUser = {
  id: 'admin-1', email: 'admin@example.test', fullName: 'Admin Uno', role: 'ADMIN',
};
const CASHIER: AuthUser = { ...ADMIN, id: 'cashier-1', role: 'CASHIER' };

const PRODUCT: Product = {
  id: 'product-1', sku: 'JAM-01', name: 'Jamón', cost: '4.00', price: '10.50',
  stock: 4, minStock: 2, isActive: true, lowStock: false,
  createdAt: '2026-12-01T12:00:00.000Z', updatedAt: '2026-12-01T12:00:00.000Z',
};

const SALE_ROW: SaleListItem = {
  id: 'sale-12345678', userId: 'cashier-1', userName: 'Cajero Uno', total: '21.00',
  paymentMethod: 'CASH', itemsCount: 2, createdAt: '2026-12-22T12:00:00.000Z', voided: false,
};

const SALE: Sale = {
  id: SALE_ROW.id, userId: SALE_ROW.userId, userName: SALE_ROW.userName, total: SALE_ROW.total,
  paymentMethod: 'CASH', note: 'Compra de prueba', createdAt: SALE_ROW.createdAt,
  voided: false, refundCode: null,
  items: [{ id: 'item-1', productId: PRODUCT.id, productSku: PRODUCT.sku,
    productName: PRODUCT.name, quantity: 2, unitPrice: '10.50', subtotal: '21.00' }],
};

const INDICATORS: Indicators = {
  from: '2026-12-01T00:00:00.000Z', to: '2026-12-22T23:59:59.999Z',
  salesCount: 1, totalAmount: '21.00', costAmount: '8.00', profitAmount: '13.00',
  marginPercent: 61.9, averageTicket: '21.00', voidedCount: 0, voidedAmount: '0.00',
  topProducts: [], payments: [], series: [],
};

function renderPage(user: AuthUser = ADMIN): void {
  render(<ToastProvider><SalesPage user={user} /></ToastProvider>);
}

describe('SalesPage - coordinación de ventas', () => {
  beforeEach(() => {
    hookMocks.useProductSearch.mockReset().mockReturnValue({ results: [PRODUCT], searching: false });
    hookMocks.useSalesHistory.mockReset().mockReturnValue({
      sales: [], saleItems: {}, total: 0, amount: '0.00', paymentTotals: [],
      allPayments: { count: 0, amount: '0.00' }, pages: 1, indicators: null,
      loading: false, error: null, sellers: [],
    });
    hookMocks.useRefunds.mockReset().mockReturnValue({
      refunds: [], refundItems: {}, pages: 1, totals: { count: 0, amount: '0.00' },
      loading: false, error: null,
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('restringe historial y devoluciones al administrador', () => {
    renderPage(CASHIER);

    expect(screen.getByRole('tab', { name: 'Nueva venta' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Historial' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Devoluciones' })).not.toBeInTheDocument();
    expect(hookMocks.useSalesHistory).toHaveBeenLastCalledWith(expect.objectContaining({ active: false, isAdmin: false }));
    expect(hookMocks.useRefunds).toHaveBeenLastCalledWith(expect.objectContaining({ active: false, isAdmin: false }));
  });

  it('activa cada vista administrativa al cambiar de pestaña', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    expect(hookMocks.useSalesHistory).toHaveBeenLastCalledWith(expect.objectContaining({ active: true, isAdmin: true }));

    fireEvent.click(screen.getByRole('tab', { name: 'Devoluciones' }));
    expect(hookMocks.useRefunds).toHaveBeenLastCalledWith(expect.objectContaining({ active: true, isAdmin: true }));
  });

  it('agrega productos, limita el aumento al stock y valida cantidades ingresadas', () => {
    const limitedProduct = { ...PRODUCT, stock: 2 };
    hookMocks.useProductSearch.mockReturnValue({ results: [limitedProduct], searching: false });
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar una unidad de Jamón' }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar una unidad de Jamón' }));
    const quantity = screen.getByRole('textbox', { name: 'Cantidad de Jamón' });
    expect(quantity).toHaveValue('2');

    fireEvent.change(quantity, { target: { value: '3' } });
    fireEvent.blur(quantity);
    fireEvent.click(screen.getByRole('button', { name: 'Registrar venta' }));

    expect(screen.getByText('Stock insuficiente para Jamón: disponible 2.')).toBeInTheDocument();
    expect(vi.spyOn(salesApi, 'create')).not.toHaveBeenCalled();
  });

  it('no confirma una venta vacía', () => {
    const create = vi.spyOn(salesApi, 'create');
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Registrar venta' }));

    expect(screen.getByText('Agrega al menos un producto a la venta.')).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it('crea la venta, normaliza la nota y restablece el formulario', async () => {
    const create = vi.spyOn(salesApi, 'create').mockResolvedValue(SALE);
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    fireEvent.change(screen.getByRole('combobox', { name: /Método de pago/ }), { target: { value: 'CARD' } });
    fireEvent.change(screen.getByPlaceholderText(/cliente frecuente/), { target: { value: 'cliente   frecuente' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar venta' }));

    const dialog = screen.getByRole('dialog', { name: 'Confirmar venta' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Registrar venta' }));

    await waitFor(() => expect(create).toHaveBeenCalledExactlyOnceWith({
      items: [{ productId: PRODUCT.id, quantity: 1 }],
      note: 'cliente frecuente',
      paymentMethod: 'CARD',
    }));
    expect(await screen.findByRole('status')).toHaveTextContent('Venta registrada.');
    expect(screen.getByText('Carrito vacío')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Método de pago/ })).toHaveValue('CASH');
    expect(screen.getByPlaceholderText(/cliente frecuente/)).toHaveValue('');
  });

  it.each([
    [new ApiError(409, 'Stock insuficiente'), 'Stock insuficiente'],
    [new Error('fallo de red'), 'No se pudo registrar la venta'],
  ])('presenta el error del registro y cierra la confirmación', async (failure, message) => {
    vi.spyOn(salesApi, 'create').mockRejectedValue(failure);
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar venta' }));
    const dialog = screen.getByRole('dialog', { name: 'Confirmar venta' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Registrar venta' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Confirmar venta' })).not.toBeInTheDocument();
  });

  it('aplica búsqueda de historial con debounce y limpia filtros', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    fireEvent.change(screen.getByLabelText('Buscar en ventas'), { target: { value: '  jamón  ' } });

    await waitFor(() => {
      expect(hookMocks.useSalesHistory).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'jamón', page: 1 }));
    }, { timeout: 1500 });

    fireEvent.change(screen.getByLabelText('Filtrar por método de pago'), { target: { value: 'CARD' } });
    expect(hookMocks.useSalesHistory).toHaveBeenLastCalledWith(expect.objectContaining({ paymentFilter: 'CARD' }));
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(screen.getByLabelText('Filtrar por método de pago')).toHaveValue('all');
    expect(screen.getByLabelText('Buscar en ventas')).toHaveValue('');
  });

  it('abre el detalle de una venta y permite anularla con motivo', async () => {
    hookMocks.useSalesHistory.mockReturnValue({
      sales: [SALE_ROW], saleItems: { [SALE_ROW.id]: SALE.items }, total: 1, amount: '21.00',
      paymentTotals: [], allPayments: { count: 1, amount: '21.00' }, pages: 2, indicators: INDICATORS,
      loading: false, error: null, sellers: [],
    });
    const findOne = vi.spyOn(salesApi, 'findOne').mockResolvedValue(SALE);
    const voidSale = vi.spyOn(salesApi, 'voidSale').mockResolvedValue({
      id: 'refund-1', number: 1, code: 'DEV-0001', saleId: SALE_ROW.id, total: SALE.total,
      paymentMethod: 'CASH', reason: 'Error de registro', createdAt: SALE.createdAt,
    });
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Ver' }));
    expect(await screen.findByRole('dialog', { name: 'Detalle de venta' })).toHaveTextContent('Jamón');
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Detalle de venta' })).getAllByRole('button', { name: 'Cerrar' })[0]);

    fireEvent.click(screen.getByRole('button', { name: 'Anular' }));
    fireEvent.change(screen.getByPlaceholderText(/Ej\. cliente desistió/), { target: { value: 'Error de registro' } });
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Anular venta' })).getByRole('button', { name: 'Anular venta' }));

    await waitFor(() => expect(voidSale).toHaveBeenCalledExactlyOnceWith(SALE_ROW.id, 'Error de registro'));
    expect(await screen.findByRole('status')).toHaveTextContent('Venta anulada (DEV-0001).');
    expect(hookMocks.useSalesHistory).toHaveBeenLastCalledWith(expect.objectContaining({ reloadKey: 1 }));
    expect(findOne).toHaveBeenCalledWith(SALE_ROW.id);
  });

  it('muestra el error al fallar la anulación y abre venta desde devoluciones', async () => {
    const voidSale = vi.spyOn(salesApi, 'voidSale').mockRejectedValue(new ApiError(409, 'La venta ya fue anulada'));
    hookMocks.useSalesHistory.mockReturnValue({
      sales: [SALE_ROW], saleItems: {}, total: 1, amount: '21.00', paymentTotals: [],
      allPayments: { count: 1, amount: '21.00' }, pages: 1, indicators: null, loading: false, error: null, sellers: [],
    });
    hookMocks.useRefunds.mockReturnValue({
      refunds: [{ id: 'refund-1', number: 1, code: 'DEV-0001', saleId: SALE_ROW.id,
        userId: SALE_ROW.userId, userName: SALE_ROW.userName, voidedByName: 'Admin Uno',
        total: SALE_ROW.total, paymentMethod: 'CASH', reason: null, createdAt: SALE_ROW.createdAt, itemsCount: 1 }],
      refundItems: {}, pages: 1, totals: { count: 1, amount: '21.00' }, loading: false, error: null,
    });
    const findOne = vi.spyOn(salesApi, 'findOne').mockResolvedValue(SALE);
    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Anular' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Anular venta' })).getByRole('button', { name: 'Anular venta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('La venta ya fue anulada');
    expect(voidSale).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('tab', { name: 'Devoluciones' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Ver venta' }));
    expect(await screen.findByRole('dialog', { name: 'Detalle de venta' })).toBeInTheDocument();
    expect(findOne).toHaveBeenCalledWith(SALE_ROW.id);
  });

  it('suma una unidad al volver a agregar un producto que ya está en el carrito', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    expect(screen.getByRole('textbox', { name: 'Cantidad de Jamón' })).toHaveValue('2');
  });

  it('bloquea el alta al superar la cantidad máxima de productos distintos', async () => {
    const products = Array.from({ length: 51 }, (_, index) => ({
      ...PRODUCT,
      id: 'product-' + (index + 1),
      sku: 'SKU-' + (index + 1),
      name: 'Producto ' + (index + 1),
      stock: 2,
    }));
    hookMocks.useProductSearch.mockReturnValue({ results: products, searching: false });
    renderPage();

    for (let index = 0; index < 50; index += 1) {
      fireEvent.click(screen.getAllByRole('button', { name: /^Agregar$/ })[index]);
    }
    fireEvent.click(screen.getAllByRole('button', { name: /^Agregar$/ })[50]);

    expect(screen.getByText('50 líneas')).toBeInTheDocument();
    expect(await screen.findByText('Máximo 50 productos distintos por venta.')).toBeInTheDocument();
  }, 60000);

  it.each([
    [new ApiError(503, 'Servicio de ventas no disponible'), 'Servicio de ventas no disponible'],
    [new Error('offline'), 'No se pudo abrir la venta'],
  ])('notifica el error al consultar el detalle: $1', async (failure, message) => {
    hookMocks.useSalesHistory.mockReturnValue({
      sales: [SALE_ROW], saleItems: {}, total: 1, amount: '21.00', paymentTotals: [],
      allPayments: { count: 1, amount: '21.00' }, pages: 1, indicators: null,
      loading: false, error: null, sellers: [],
    });
    vi.spyOn(salesApi, 'findOne').mockRejectedValue(failure);
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Detalle de venta' })).not.toBeInTheDocument();
  });

  it('mantiene el diálogo de anulación y presenta un error genérico si falla la API', async () => {
    hookMocks.useSalesHistory.mockReturnValue({
      sales: [SALE_ROW], saleItems: {}, total: 1, amount: '21.00', paymentTotals: [],
      allPayments: { count: 1, amount: '21.00' }, pages: 1, indicators: null,
      loading: false, error: null, sellers: [],
    });
    vi.spyOn(salesApi, 'voidSale').mockRejectedValue(new Error('offline'));
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Anular' }));
    const dialog = screen.getByRole('dialog', { name: 'Anular venta' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Anular venta' }));

    expect(await within(dialog).findByText('No se pudo anular la venta')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Anular venta' })).toBeInTheDocument();
  });


  // LCOV-RAMAS-VENTAS-20261224
  it('conecta filtros administrativos, paginación y regreso a Nueva venta', () => {
    const seller = {
      id: 'cashier-1', email: 'caja@example.test', fullName: 'Cajero Uno', role: 'CASHIER',
      isActive: true, createdAt: SALE_ROW.createdAt, updatedAt: SALE_ROW.createdAt,
    };
    hookMocks.useSalesHistory.mockReturnValue({
      sales: [], saleItems: {}, total: 30, amount: '630.00', paymentTotals: [],
      allPayments: { count: 30, amount: '630.00' }, pages: 3, indicators: null,
      loading: false, error: null, sellers: [seller],
    });
    hookMocks.useRefunds.mockReturnValue({
      refunds: [], refundItems: {}, pages: 3, totals: { count: 30, amount: '630.00' },
      loading: false, error: null,
    });
    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(hookMocks.useSalesHistory).toHaveBeenLastCalledWith(expect.objectContaining({ active: true, page: 2 }));
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    fireEvent.change(screen.getByLabelText('Vendedor'), { target: { value: 'cashier-1' } });
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-12-22' } });
    expect(hookMocks.useSalesHistory).toHaveBeenLastCalledWith(expect.objectContaining({
      active: true, page: 1, sellerFilter: 'cashier-1',
      fromDate: '2026-12-01', toDate: '2026-12-22',
    }));

    fireEvent.click(screen.getByRole('tab', { name: 'Nueva venta' }));
    expect(hookMocks.useSalesHistory).toHaveBeenLastCalledWith(expect.objectContaining({ active: false }));
    fireEvent.click(screen.getByRole('tab', { name: 'Devoluciones' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(hookMocks.useRefunds).toHaveBeenLastCalledWith(expect.objectContaining({ active: true, page: 2 }));
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(hookMocks.useRefunds).toHaveBeenLastCalledWith(expect.objectContaining({ active: true, page: 1 }));
  });

  it('cierra los diálogos de confirmación y anulación desde la página', () => {
    hookMocks.useSalesHistory.mockReturnValue({
      sales: [SALE_ROW], saleItems: {}, total: 1, amount: '21.00', paymentTotals: [],
      allPayments: { count: 1, amount: '21.00' }, pages: 1, indicators: null,
      loading: false, error: null, sellers: [],
    });
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar venta' }));
    const confirmDialog = screen.getByRole('dialog', { name: 'Confirmar venta' });
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog', { name: 'Confirmar venta' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Historial' }));
    fireEvent.click(screen.getByRole('button', { name: 'Anular' }));
    const voidDialog = screen.getByRole('dialog', { name: 'Anular venta' });
    fireEvent.click(within(voidDialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog', { name: 'Anular venta' })).not.toBeInTheDocument();
  });

  it('permite al cajero completar una venta sin activar refresco administrativo', async () => {
    const create = vi.spyOn(salesApi, 'create').mockResolvedValue(SALE);
    renderPage(CASHIER);
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar venta' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Confirmar venta' }))
      .getByRole('button', { name: 'Registrar venta' }));

    await waitFor(() => expect(create).toHaveBeenCalledOnce());
    expect(await screen.findByRole('status')).toHaveTextContent('Venta registrada.');
    expect(hookMocks.useSalesHistory).toHaveBeenLastCalledWith(expect.objectContaining({ isAdmin: false }));
  });

  it('conserva la cantidad si se borra el borrador y quita una unidad o la línea', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    const quantity = screen.getByRole('textbox', { name: 'Cantidad de Jamón' });
    quantity.focus();
    fireEvent.change(quantity, { target: { value: '' } });
    fireEvent.blur(quantity);
    expect(screen.getByRole('textbox', { name: 'Cantidad de Jamón' })).toHaveValue('1');

    fireEvent.click(screen.getByRole('button', { name: 'Quitar una unidad de Jamón' }));
    expect(screen.getByText('Carrito vacío')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Jamón de la venta' }));
    expect(screen.getByText('Carrito vacío')).toBeInTheDocument();
  });

  it('actualiza una línea existente y registra la cantidad confirmada de ambas', async () => {
    const salami: Product = {
      ...PRODUCT, id: 'product-2', sku: 'SAL-01', name: 'Salami', price: '5.00', stock: 5,
    };
    const create = vi.spyOn(salesApi, 'create').mockResolvedValue(SALE);
    hookMocks.useProductSearch.mockReturnValue({ results: [PRODUCT, salami], searching: false });
    renderPage();

    const addButtons = screen.getAllByRole('button', { name: /^Agregar$/ });
    fireEvent.click(addButtons[0]);
    fireEvent.click(addButtons[1]);
    fireEvent.click(addButtons[0]);
    expect(screen.getByRole('textbox', { name: 'Cantidad de Jamón' })).toHaveValue('2');
    expect(screen.getByRole('textbox', { name: 'Cantidad de Salami' })).toHaveValue('1');

    const jamonQuantity = screen.getByRole('textbox', { name: 'Cantidad de Jamón' });
    jamonQuantity.focus();
    fireEvent.change(jamonQuantity, { target: { value: '3' } });
    fireEvent.blur(jamonQuantity);
    expect(screen.getByRole('textbox', { name: 'Cantidad de Jamón' })).toHaveValue('3');
    expect(screen.getByRole('textbox', { name: 'Cantidad de Salami' })).toHaveValue('1');

    fireEvent.click(screen.getByRole('button', { name: 'Registrar venta' }));
    const dialog = screen.getByRole('dialog', { name: 'Confirmar venta' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Registrar venta' }));

    await waitFor(() => expect(create).toHaveBeenCalledExactlyOnceWith({
      items: [
        { productId: PRODUCT.id, quantity: 3 },
        { productId: salami.id, quantity: 1 },
      ],
      note: undefined,
      paymentMethod: 'CASH',
    }));
  });

  it('descarta el borrador con Escape y no lo confirma al salir del campo', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));
    const quantity = screen.getByRole('textbox', { name: 'Cantidad de Jamón' });
    quantity.focus();
    fireEvent.change(quantity, { target: { value: '4' } });
    expect(quantity).toHaveValue('4');

    fireEvent.keyDown(quantity, { key: 'Escape' });
    expect(quantity).toHaveValue('1');
    fireEvent.blur(quantity);
    expect(quantity).toHaveValue('1');
  });

  it('rechaza agregar un producto agotado aunque se dispare el evento', () => {
    const agotado: Product = { ...PRODUCT, stock: 1 };
    hookMocks.useProductSearch.mockReturnValue({ results: [agotado], searching: false });
    renderPage();

    const addButton = screen.getByRole('button', { name: /^Agregar$/ });
    expect(addButton).toBeEnabled();
    agotado.stock = 0;
    fireEvent.click(addButton);

    expect(screen.getByText('Ese producto no tiene stock disponible.')).toBeInTheDocument();
  });

  it('usa el borrador editado al incrementar la cantidad', () => {
    hookMocks.useProductSearch.mockReturnValue({ results: [{ ...PRODUCT, stock: 6 }], searching: false });
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));

    const quantity = screen.getByRole('textbox', { name: 'Cantidad de Jamón' });
    fireEvent.focus(quantity);
    fireEvent.change(quantity, { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar una unidad de Jamón' }));

    expect(quantity).toHaveValue('4');
  });

  it('usa la cantidad actual si el borrador queda vacío al incrementar', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Agregar$/ }));

    const quantity = screen.getByRole('textbox', { name: 'Cantidad de Jamón' });
    fireEvent.focus(quantity);
    fireEvent.change(quantity, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar una unidad de Jamón' }));

    expect(quantity).toHaveValue('2');
  });

  it('conserva el borrador de otro producto al quitar una línea', () => {
    const salami: Product = {
      ...PRODUCT,
      id: 'product-2',
      sku: 'SAL-01',
      name: 'Salami',
      stock: 3,
    };
    hookMocks.useProductSearch.mockReturnValue({ results: [PRODUCT, salami], searching: false });
    renderPage();

    const addButtons = screen.getAllByRole('button', { name: /^Agregar$/ });
    fireEvent.click(addButtons[0]);
    fireEvent.click(addButtons[1]);

    const quantity = screen.getByRole('textbox', { name: 'Cantidad de Jamón' });
    fireEvent.focus(quantity);
    fireEvent.change(quantity, { target: { value: '2' } });

    fireEvent.click(screen.getByRole('button', { name: 'Quitar Salami de la venta' }));
    expect(screen.queryByRole('textbox', { name: 'Cantidad de Salami' })).not.toBeInTheDocument();
    expect(quantity).toHaveValue('2');

    fireEvent.click(screen.getByRole('button', { name: 'Quitar Jamón de la venta' }));
    expect(screen.getByText('Carrito vacío')).toBeInTheDocument();
  });
});
