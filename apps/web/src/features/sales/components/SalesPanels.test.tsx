import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { NewSalePanel } from './NewSalePanel';
import { SalesHistoryPanel } from './SalesHistoryPanel';
import { RefundsPanel } from './RefundsPanel';
import { SaleDialogs } from './SaleDialogs';
import type { Indicators, Product, RefundListItem, Sale, SaleItem, SaleListItem } from '../../../shared/types';

const PRODUCT: Product = {
  id: 'p1', sku: 'JAM-01', name: 'Jamón', cost: '4.00', price: '10.50', stock: 4,
  minStock: 2, isActive: true, lowStock: false,
  createdAt: '2026-12-01T12:00:00.000Z', updatedAt: '2026-12-01T12:00:00.000Z',
};
const ITEM: SaleItem = {
  id: 'item-1', productId: 'p1', productSku: 'JAM-01', productName: 'Jamón', quantity: 2,
  unitPrice: '10.50', subtotal: '21.00',
};
const SALE_ROW: SaleListItem = {
  id: 'sale-12345678', userId: 'cashier-1', userName: 'Cajero Uno', total: '21.00',
  paymentMethod: 'CASH', itemsCount: 1, createdAt: '2026-12-22T12:00:00.000Z', voided: false,
};
const REFUND: RefundListItem = {
  id: 'refund-1', number: 1, code: 'DEV-0001', saleId: SALE_ROW.id, userId: SALE_ROW.userId,
  userName: SALE_ROW.userName, voidedByName: 'Admin Uno', total: SALE_ROW.total,
  paymentMethod: 'CASH', reason: 'Error de registro', createdAt: SALE_ROW.createdAt, itemsCount: 1,
};
const INDICATORS: Indicators = {
  from: '2026-12-01T00:00:00.000Z', to: '2026-12-22T23:59:59.999Z', salesCount: 1,
  totalAmount: '21.00', costAmount: '8.00', profitAmount: '13.00', marginPercent: 61.9,
  averageTicket: '21.00', voidedCount: 0, voidedAmount: '0.00',
  topProducts: [{ productId: 'p1', name: 'Jamón', quantity: 2, amount: '21.00' }], payments: [], series: [],
};

function renderNewSale(overrides: Partial<ComponentProps<typeof NewSalePanel>> = {}) {
  const props: ComponentProps<typeof NewSalePanel> = {
    search: '', onSearchChange: vi.fn(), results: [], searching: false, cart: [],
    quantityDraft: null, setQuantityDraft: vi.fn(), onAddToCart: vi.fn(), onRemoveLine: vi.fn(),
    onCommitQuantity: vi.fn(), onStepQuantity: vi.fn(), paymentMethod: 'CASH',
    onPaymentMethodChange: vi.fn(), note: '', onNoteChange: vi.fn(), visibleError: null,
    saving: false, total: 0, onRequestSale: vi.fn(), ...overrides,
  };
  return { ...render(<NewSalePanel {...props} />), props };
}

describe('NewSalePanel', () => {
  it('muestra búsqueda vacía, carrito vacío y aviso de búsqueda', () => {
    renderNewSale({ searching: true });
    expect(screen.getByText('Buscando…')).toBeInTheDocument();
    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
    expect(screen.getByText('Carrito vacío')).toBeInTheDocument();
  });

  it('muestra estados de inventario y bloquea agregar un producto agotado', () => {
    const exhausted = { ...PRODUCT, id: 'p0', name: 'Queso', stock: 0, lowStock: false };
    const low = { ...PRODUCT, id: 'p2', name: 'Salami', stock: 1, lowStock: true };
    renderNewSale({ results: [exhausted, low, PRODUCT] });

    expect(screen.getByText('stock 0 · Agotado')).toBeInTheDocument();
    expect(screen.getByText('stock 1 · Bajo')).toBeInTheDocument();
    const addButtons = screen.getAllByRole('button', { name: /^Agregar$/ });
    expect(addButtons[0]).toBeDisabled();
    fireEvent.click(addButtons[1]);
    expect(screen.getByText('stock 4')).toBeInTheDocument();
  });

  it('envía cambios de cantidad, nota, método y solicitud de venta', () => {
    const onSearchChange = vi.fn();
    const onAddToCart = vi.fn();
    const onRemoveLine = vi.fn();
    const onCommitQuantity = vi.fn();
    const onStepQuantity = vi.fn();
    const onPaymentMethodChange = vi.fn();
    const onNoteChange = vi.fn();
    const onRequestSale = vi.fn();
    const { props } = renderNewSale({
      results: [PRODUCT], cart: [{ product: PRODUCT, quantity: 2 }],
      quantityDraft: { productId: PRODUCT.id, value: '2' },
      onSearchChange, onAddToCart, onRemoveLine, onCommitQuantity, onStepQuantity,
      onPaymentMethodChange, onNoteChange, onRequestSale, visibleError: 'Revisa el stock',
    });

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar producto para vender' }), { target: { value: 'jam' } });
    fireEvent.click(screen.getAllByRole('button', { name: /^Agregar$/ })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Quitar una unidad de Jamón' }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar una unidad de Jamón' }));
    const quantity = screen.getByRole('textbox', { name: 'Cantidad de Jamón' });
    fireEvent.change(quantity, { target: { value: '5a2' } });
    expect(props.setQuantityDraft).toHaveBeenCalledWith({ productId: PRODUCT.id, value: '52' });
    fireEvent.blur(quantity);
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Jamón de la venta' }));
    fireEvent.change(screen.getByRole('combobox', { name: /Método de pago/ }), { target: { value: 'TRANSFER' } });
    fireEvent.change(screen.getByPlaceholderText(/cliente frecuente/), { target: { value: 'nota de prueba' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar venta' }));

    expect(onSearchChange).toHaveBeenCalledWith('jam');
    expect(onAddToCart).toHaveBeenCalledWith(PRODUCT);
    expect(onStepQuantity).toHaveBeenNthCalledWith(1, { product: PRODUCT, quantity: 2 }, -1);
    expect(onStepQuantity).toHaveBeenNthCalledWith(2, { product: PRODUCT, quantity: 2 }, 1);
    expect(onCommitQuantity).toHaveBeenCalledWith(PRODUCT.id);
    expect(onRemoveLine).toHaveBeenCalledWith(PRODUCT.id);
    expect(onPaymentMethodChange).toHaveBeenCalledWith('TRANSFER');
    expect(onNoteChange).toHaveBeenCalledWith('nota de prueba');
    expect(onRequestSale).toHaveBeenCalledOnce();
    expect(screen.getByRole('alert')).toHaveTextContent('Revisa el stock');
  });

  it('muestra el total y bloquea el registro mientras guarda', () => {
    renderNewSale({
      cart: [{ product: PRODUCT, quantity: 1 }], total: 10.5, saving: true,
    });
    expect(screen.getByText('Registrando…')).toBeDisabled();
    expect(screen.getByText('Total').parentElement).toHaveTextContent(/10,50/);
  });
});

function historyProps(overrides: Partial<ComponentProps<typeof SalesHistoryPanel>> = {}): ComponentProps<typeof SalesHistoryPanel> {
  return {
    error: null, total: 0, amount: '0.00', paymentTotals: [], allPayments: { count: 0, amount: '0.00' },
    search: '', onSearchChange: vi.fn(), paymentFilter: 'all', onPaymentFilterChange: vi.fn(),
    sellerFilter: 'all', onSellerFilterChange: vi.fn(), sellers: [], fromDate: '', onFromDateChange: vi.fn(),
    toDate: '', onToDateChange: vi.fn(), onClearFilters: vi.fn(), loading: false, sales: [], saleItems: {},
    page: 1, pages: 1, onPreviousPage: vi.fn(), onNextPage: vi.fn(), onOpenDetail: vi.fn(),
    onVoid: vi.fn(), indicators: null, ...overrides,
  };
}

describe('SalesHistoryPanel', () => {
  it('distingue lista vacía, filtros y límites de paginación', () => {
    const props = historyProps({ error: 'Error de consulta', search: 'xyz' });
    render(<SalesHistoryPanel {...props} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Error de consulta');
    expect(screen.getByText('No hay ventas para los filtros aplicados.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('muestra ventas, resumen, indicadores y delega filtros, detalle y anulación', () => {
    const onSearchChange = vi.fn();
    const onPaymentFilterChange = vi.fn();
    const onSellerFilterChange = vi.fn();
    const onFromDateChange = vi.fn();
    const onToDateChange = vi.fn();
    const onClearFilters = vi.fn();
    const onPreviousPage = vi.fn();
    const onNextPage = vi.fn();
    const onOpenDetail = vi.fn();
    const onVoid = vi.fn();
    render(<SalesHistoryPanel {...historyProps({
      total: 1, amount: '21.00', paymentTotals: [{ paymentMethod: 'CASH', count: 1, amount: '21.00' }],
      allPayments: { count: 1, amount: '21.00' }, sales: [SALE_ROW], saleItems: { [SALE_ROW.id]: [ITEM] },
      page: 2, pages: 3, indicators: INDICATORS,
      sellers: [{ id: 'cashier-1', email: 'caja@example.test', fullName: 'Cajero Uno', role: 'CASHIER',
        isActive: true, createdAt: SALE_ROW.createdAt, updatedAt: SALE_ROW.createdAt }],
      onSearchChange, onPaymentFilterChange, onSellerFilterChange, onFromDateChange, onToDateChange,
      onClearFilters, onPreviousPage, onNextPage, onOpenDetail, onVoid,
    })} />);

    expect(screen.getByText('Más vendidos')).toBeInTheDocument();
    expect(screen.getAllByText('Jamón').length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Buscar en ventas'), { target: { value: 'jamón' } });
    fireEvent.change(screen.getByLabelText('Filtrar por método de pago'), { target: { value: 'CARD' } });
    fireEvent.change(screen.getByLabelText('Vendedor'), { target: { value: 'cashier-1' } });
    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-12-22' } });
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver' }));
    fireEvent.click(screen.getByRole('button', { name: 'Anular' }));

    expect(onSearchChange).toHaveBeenCalledWith('jamón');
    expect(onPaymentFilterChange).toHaveBeenCalledWith('CARD');
    expect(onSellerFilterChange).toHaveBeenCalledWith('cashier-1');
    expect(onFromDateChange).toHaveBeenCalledWith('2026-12-01');
    expect(onToDateChange).toHaveBeenCalledWith('2026-12-22');
    expect(onClearFilters).toHaveBeenCalledOnce();
    expect(onPreviousPage).toHaveBeenCalledOnce();
    expect(onNextPage).toHaveBeenCalledOnce();
    expect(onOpenDetail).toHaveBeenCalledWith(SALE_ROW.id);
    expect(onVoid).toHaveBeenCalledWith(SALE_ROW);
  });

  it('muestra estado de carga sin presentar el vacío', () => {
    render(<SalesHistoryPanel {...historyProps({ loading: true })} />);
    expect(screen.getByText('Últimas ventas')).toBeInTheDocument();
    expect(screen.queryByText('No hay ventas vigentes registradas.')).not.toBeInTheDocument();
  });
});

function refundProps(overrides: Partial<ComponentProps<typeof RefundsPanel>> = {}): ComponentProps<typeof RefundsPanel> {
  return {
    error: null, total: 0, amount: '0.00', loading: false, refunds: [], refundItems: {},
    page: 1, pages: 1, onPreviousPage: vi.fn(), onNextPage: vi.fn(), onOpenSale: vi.fn(), ...overrides,
  };
}

describe('RefundsPanel', () => {
  it('presenta el estado vacío y el error de carga', () => {
    render(<RefundsPanel {...refundProps({ error: 'No disponible' })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('No disponible');
    expect(screen.getByText('Sin devoluciones')).toBeInTheDocument();
  });

  it('presenta devolución y delega navegación y apertura de venta', () => {
    const onPreviousPage = vi.fn();
    const onNextPage = vi.fn();
    const onOpenSale = vi.fn();
    render(<RefundsPanel {...refundProps({
      total: 1, amount: '21.00', refunds: [REFUND], refundItems: { [REFUND.id]: [ITEM] },
      page: 2, pages: 3, onPreviousPage, onNextPage, onOpenSale,
    })} />);
    expect(screen.getByText('DEV-0001')).toBeInTheDocument();
    expect(screen.getAllByText('Jamón').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ver venta' }));
    expect(onPreviousPage).toHaveBeenCalledOnce();
    expect(onNextPage).toHaveBeenCalledOnce();
    expect(onOpenSale).toHaveBeenCalledWith(REFUND.saleId);
  });
});

const DIALOG_SALE: Sale = {
  id: SALE_ROW.id, userId: SALE_ROW.userId, userName: SALE_ROW.userName, total: '21.00',
  paymentMethod: 'CASH', note: 'Nota registrada', createdAt: SALE_ROW.createdAt, voided: true,
  refundCode: 'DEV-0001', items: [ITEM],
};

function dialogProps(overrides: Partial<ComponentProps<typeof SaleDialogs>> = {}): ComponentProps<typeof SaleDialogs> {
  return {
    confirming: false, saving: false, onConfirmSale: vi.fn(), onCloseConfirm: vi.fn(),
    cart: [{ product: PRODUCT, quantity: 2 }], total: 21, paymentMethod: 'CASH', note: '',
    voiding: null, onCloseVoid: vi.fn(), onConfirmVoid: vi.fn(), voidReason: '', onVoidReasonChange: vi.fn(),
    voidBusy: false, voidError: null, detailLoading: false, detail: null, onCloseDetail: vi.fn(), ...overrides,
  };
}

describe('SaleDialogs', () => {
  it('confirma o cierre de la venta y refleja el estado de guardado', () => {
    const onConfirmSale = vi.fn();
    const onCloseConfirm = vi.fn();
    const { rerender } = render(<SaleDialogs {...dialogProps({ confirming: true, onConfirmSale, onCloseConfirm })} />);
    const dialog = screen.getByRole('dialog', { name: 'Confirmar venta' });
    expect(within(dialog).getByText(/Jamón/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Registrar venta' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(onConfirmSale).toHaveBeenCalledOnce();
    expect(onCloseConfirm).toHaveBeenCalledOnce();

    rerender(<SaleDialogs {...dialogProps({ confirming: true, saving: true })} />);
    expect(within(screen.getByRole('dialog', { name: 'Confirmar venta' })).getByRole('button', { name: 'Registrar venta' })).toBeDisabled();
  });

  it('edita el motivo y muestra un error al anular', () => {
    const onConfirmVoid = vi.fn();
    const onCloseVoid = vi.fn();
    const onVoidReasonChange = vi.fn();
    render(<SaleDialogs {...dialogProps({
      voiding: SALE_ROW, voidError: 'La venta ya fue anulada', onConfirmVoid, onCloseVoid, onVoidReasonChange,
    })} />);
    const dialog = screen.getByRole('dialog', { name: 'Anular venta' });
    fireEvent.change(within(dialog).getByPlaceholderText(/Ej\. cliente desistió/), { target: { value: 'Error de caja' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Anular venta' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(onVoidReasonChange).toHaveBeenCalledWith('Error de caja');
    expect(onConfirmVoid).toHaveBeenCalledOnce();
    expect(onCloseVoid).toHaveBeenCalledOnce();
    expect(screen.getByRole('alert')).toHaveTextContent('La venta ya fue anulada');
  });

  it('muestra detalle anulado, unidades, nota y cierre', () => {
    const onCloseDetail = vi.fn();
    render(<SaleDialogs {...dialogProps({ detailLoading: true, detail: DIALOG_SALE, onCloseDetail })} />);
    expect(screen.getByText('Abriendo venta…')).toBeInTheDocument();
    const dialog = screen.getByRole('dialog', { name: 'Detalle de venta' });
    expect(within(dialog).getByRole('status')).toHaveTextContent('Venta anulada');
    expect(within(dialog).getByText('DEV-0001')).toBeInTheDocument();
    expect(within(dialog).getByText('Nota: Nota registrada')).toBeInTheDocument();
    expect(within(dialog).getByText('1 producto · 2 unidades')).toBeInTheDocument();
    fireEvent.click(within(dialog).getAllByRole('button', { name: 'Cerrar' })[0]);
    expect(onCloseDetail).toHaveBeenCalledOnce();
  });
});


describe('SalesPanels - ramas adicionales', () => {
  it('no presenta el estado vacío de devoluciones mientras carga', () => {
    render(<RefundsPanel {...refundProps({ loading: true })} />);
    expect(screen.getByText('Ventas anuladas')).toBeInTheDocument();
    expect(screen.queryByText('Sin devoluciones')).not.toBeInTheDocument();
  });

  it('muestra el detalle vigente de una venta sin devolución ni productos', () => {
    const activeSale: Sale = {
      ...DIALOG_SALE,
      voided: false,
      refundCode: null,
      note: null,
      items: [],
    };
    render(<SaleDialogs {...dialogProps({ detail: activeSale })} />);
    const dialog = screen.getByRole('dialog', { name: 'Detalle de venta' });
    expect(within(dialog).getByText('Vigente')).toBeInTheDocument();
    expect(within(dialog).queryByText('Venta anulada')).not.toBeInTheDocument();
    expect(within(dialog).queryByText('Devolución')).not.toBeInTheDocument();
    expect(within(dialog).getByText('0 productos · 0 unidades')).toBeInTheDocument();
  });

  it('usa la cantidad guardada y confirma o descarta el borrador del stepper', () => {
    const setQuantityDraft = vi.fn();
    const onCommitQuantity = vi.fn();
    renderNewSale({
      cart: [{ product: PRODUCT, quantity: 2 }],
      setQuantityDraft,
      onCommitQuantity,
    });
    const quantity = screen.getByRole('textbox', { name: 'Cantidad de Jamón' });
    expect(quantity).toHaveValue('2');

    quantity.focus();
    expect(setQuantityDraft).toHaveBeenCalledWith({ productId: PRODUCT.id, value: '2' });
    fireEvent.keyDown(quantity, { key: 'Enter' });
    expect(onCommitQuantity).toHaveBeenCalledWith(PRODUCT.id);
    fireEvent.keyDown(quantity, { key: 'Escape' });
    expect(setQuantityDraft).toHaveBeenLastCalledWith(null);
  });

  // LCOV-RAMAS-VENTAS-20261224
  it('muestra el fallback del vendedor y el singular cuando la venta suma una unidad', () => {
    const oneUnitSale: Sale = {
      ...DIALOG_SALE,
      userName: undefined,
      voided: false,
      refundCode: null,
      note: null,
      items: [{ ...ITEM, quantity: 1, subtotal: '10.50' }],
    };
    render(<SaleDialogs {...dialogProps({ detail: oneUnitSale })} />);
    const dialog = screen.getByRole('dialog', { name: 'Detalle de venta' });
    expect(within(dialog).getByText('—')).toBeInTheDocument();
    expect(within(dialog).getByText('1 producto · 1 unidad')).toBeInTheDocument();
  });
});
