import type { ReactElement } from 'react';
import { Button, EmptyState, FilterBar, SearchField, Spinner } from '../../../shared/ui';
import { formatDateTime, formatMoney, formatNumber } from '../../../shared/utils';
import { PAYMENT_OPTIONS, paymentMethodLabel } from '../model/payment';
import { summarizeSaleProducts } from '../model/summary';
import type {
  Indicators,
  PaymentMethod,
  PaymentTotal,
  SaleItem,
  SaleListItem,
  UserItem,
} from '../../../shared/types';

export function SalesHistoryPanel({
  error,
  total,
  amount,
  paymentTotals,
  allPayments,
  search,
  onSearchChange,
  paymentFilter,
  onPaymentFilterChange,
  sellerFilter,
  onSellerFilterChange,
  sellers,
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  onClearFilters,
  loading,
  sales,
  saleItems,
  page,
  pages,
  onPreviousPage,
  onNextPage,
  onOpenDetail,
  onVoid,
  indicators,
}: {
  error: string | null;
  total: number;
  amount: string;
  paymentTotals: PaymentTotal[];
  allPayments: { count: number; amount: string };
  search: string;
  onSearchChange: (value: string) => void;
  paymentFilter: 'all' | PaymentMethod;
  onPaymentFilterChange: (value: 'all' | PaymentMethod) => void;
  sellerFilter: string;
  onSellerFilterChange: (value: string) => void;
  sellers: UserItem[];
  fromDate: string;
  onFromDateChange: (value: string) => void;
  toDate: string;
  onToDateChange: (value: string) => void;
  onClearFilters: () => void;
  loading: boolean;
  sales: SaleListItem[];
  saleItems: Record<string, SaleItem[]>;
  page: number;
  pages: number;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onOpenDetail: (id: string) => void;
  onVoid: (sale: SaleListItem) => void;
  indicators: Indicators | null;
}): ReactElement {
  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}

      <section className="kpis">
        <article className="kpi">
          <p className="kpi-label">Tickets</p>
          <p className="kpi-value">{formatNumber(total)}</p>
        </article>
        <article className="kpi">
          <p className="kpi-label">Monto total</p>
          <p className="kpi-value">{formatMoney(amount)}</p>
        </article>
        <article className="kpi">
          <p className="kpi-label">Ticket promedio</p>
          <p className="kpi-value">{total > 0 ? formatMoney(Number(amount) / total) : formatMoney(0)}</p>
        </article>
      </section>

      <section className="card payment-summary" aria-label="Totales por forma de pago">
        <header className="card-head">
          <h2>Totales por forma de pago</h2>
          <span className="muted small">Sin importar el medio de pago</span>
        </header>
        <div className="payment-grid">
          {PAYMENT_OPTIONS.map((option) => {
            const row = paymentTotals.find((item) => item.paymentMethod === option.value);
            const count = row?.count ?? 0;
            return (
              <article className="payment-item" key={option.value}>
                <p className="detail-label">{option.label}</p>
                <p className="payment-amount">{formatMoney(row?.amount ?? '0.00')}</p>
                <p className="muted small">{formatNumber(count)} venta{count === 1 ? '' : 's'}</p>
              </article>
            );
          })}
          <article className="payment-item payment-total">
            <p className="detail-label">Total ventas</p>
            <p className="payment-amount">{formatMoney(allPayments.amount)}</p>
            <p className="muted small">{formatNumber(allPayments.count)} venta{allPayments.count === 1 ? '' : 's'}</p>
          </article>
        </div>
      </section>

      <FilterBar>
        <SearchField
          id="sales-history-search"
          label="Buscar en ventas"
          value={search}
          onChange={onSearchChange}
          placeholder="Producto, SKU o vendedor…"
        />
        <label className="checkbox">
          <span className="sr-only">Método de pago</span>
          <select
            aria-label="Filtrar por método de pago"
            value={paymentFilter}
            onChange={(event) => onPaymentFilterChange(event.target.value as 'all' | PaymentMethod)}
          >
            <option value="all">Todos los pagos</option>
            {PAYMENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label className="checkbox">
          <span className="sr-only">Vendedor</span>
          <select
            aria-label="Filtrar por vendedor"
            value={sellerFilter}
            onChange={(event) => onSellerFilterChange(event.target.value)}
          >
            <option value="all">Todos los vendedores</option>
            {sellers.map((seller) => (
              <option key={seller.id} value={seller.id}>{seller.fullName}</option>
            ))}
          </select>
        </label>
        <label className="filter-date">
          <span>Desde</span>
          <input type="date" value={fromDate} onChange={(event) => onFromDateChange(event.target.value)} />
        </label>
        <label className="filter-date">
          <span>Hasta</span>
          <input type="date" value={toDate} onChange={(event) => onToDateChange(event.target.value)} />
        </label>
        <Button variant="ghost" size="sm" onClick={onClearFilters}>Limpiar</Button>
      </FilterBar>

      <section className="card">
        <header className="card-head">
          <h2>Últimas ventas</h2>
          {loading && <Spinner />}
        </header>

        {!loading && sales.length === 0 ? (
          <EmptyState
            title="Sin ventas"
            description={
              search || paymentFilter !== 'all' || sellerFilter !== 'all' || fromDate || toDate
                ? 'No hay ventas para los filtros aplicados.'
                : 'No hay ventas vigentes registradas.'
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Vendedor</th>
                  <th>Productos</th>
                  <th>Pago</th>
                  <th className="num">Total</th>
                  <th className="actions-col">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{formatDateTime(sale.createdAt)}</td>
                    <td>{sale.userName}</td>
                    <td>
                      <span
                        className="product-summary"
                        title={(saleItems[sale.id] ?? []).map((item) => `${item.productName} ×${item.quantity}`).join(', ')}
                      >
                        {summarizeSaleProducts(saleItems[sale.id] ?? [])}
                      </span>
                    </td>
                    <td>{paymentMethodLabel(sale.paymentMethod)}</td>
                    <td className="num">{formatMoney(sale.total)}</td>
                    <td className="actions-col">
                      <button type="button" className="link-btn" onClick={() => onOpenDetail(sale.id)}>Ver</button>
                      <button type="button" className="link-btn danger" onClick={() => onVoid(sale)}>Anular</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <nav className="pager" aria-label="Paginación de ventas">
          <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={onPreviousPage}>Anterior</button>
          <span className="muted small">Página {page} de {pages}</span>
          <button type="button" className="btn btn-ghost" disabled={page >= pages} onClick={onNextPage}>Siguiente</button>
        </nav>
      </section>

      {indicators && indicators.topProducts.length > 0 && (
        <section className="card">
          <header className="card-head">
            <h2>Más vendidos</h2>
            <span className="muted small">Últimos 30 días</span>
          </header>
          <ul className="list">
            {indicators.topProducts.map((item, index) => (
              <li className="list-row" key={item.productId}>
                <div className="row-inline">
                  <span className="rank">{index + 1}</span>
                  <div>
                    <p className="list-title">{item.name}</p>
                    <p className="muted small">{item.quantity} unidades</p>
                  </div>
                </div>
                <strong>{formatMoney(item.amount)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
