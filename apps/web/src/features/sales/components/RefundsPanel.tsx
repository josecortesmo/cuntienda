import type { ReactElement } from 'react';
import { EmptyState, Spinner } from '../../../shared/ui';
import { formatDateTime, formatMoney, formatNumber } from '../../../shared/utils';
import { paymentMethodLabel } from '../model/payment';
import { summarizeSaleProducts } from '../model/summary';
import type { RefundListItem, SaleItem } from '../../../shared/types';

export function RefundsPanel({
  error,
  total,
  amount,
  loading,
  refunds,
  refundItems,
  page,
  pages,
  onPreviousPage,
  onNextPage,
  onOpenSale,
}: {
  error: string | null;
  total: number;
  amount: string;
  loading: boolean;
  refunds: RefundListItem[];
  refundItems: Record<string, SaleItem[]>;
  page: number;
  pages: number;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onOpenSale: (saleId: string) => void;
}): ReactElement {
  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}

      <section className="kpis">
        <article className="kpi">
          <p className="kpi-label">Devoluciones</p>
          <p className="kpi-value">{formatNumber(total)}</p>
        </article>
        <article className="kpi">
          <p className="kpi-label">Monto devuelto</p>
          <p className="kpi-value">{formatMoney(amount)}</p>
        </article>
      </section>

      <section className="card">
        <header className="card-head">
          <h2>Ventas anuladas</h2>
          {loading && <Spinner />}
        </header>

        {!loading && refunds.length === 0 ? (
          <EmptyState title="Sin devoluciones" description="Aún no se ha anulado ninguna venta." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Devolución</th>
                  <th>Productos</th>
                  <th>Fecha</th>
                  <th>Vendedor</th>
                  <th>Anulada por</th>
                  <th>Pago</th>
                  <th className="num">Total</th>
                  <th className="actions-col">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {refunds.map((refund) => (
                  <tr key={refund.id}>
                    <td data-label="Devolución">
                      <p className="list-title">{refund.code}</p>
                      {refund.reason && <p className="muted small">{refund.reason}</p>}
                    </td>
                    <td data-label="Productos">
                      <span
                        className="product-summary"
                        title={(refundItems[refund.id] ?? []).map((item) => `${item.productName} ×${item.quantity}`).join(', ')}
                      >
                        {summarizeSaleProducts(refundItems[refund.id] ?? [])}
                      </span>
                    </td>
                    <td data-label="Fecha">{formatDateTime(refund.createdAt)}</td>
                    <td data-label="Vendedor">{refund.userName}</td>
                    <td data-label="Anulada por">{refund.voidedByName}</td>
                    <td data-label="Pago">{paymentMethodLabel(refund.paymentMethod)}</td>
                    <td className="num" data-label="Total">{formatMoney(refund.total)}</td>
                    <td className="actions-col" data-label="Detalle">
                      <button type="button" className="link-btn" onClick={() => onOpenSale(refund.saleId)}>
                        Ver venta
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <nav className="pager" aria-label="Paginación de devoluciones">
          <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={onPreviousPage}>Anterior</button>
          <span className="muted small">Página {page} de {pages}</span>
          <button type="button" className="btn btn-ghost" disabled={page >= pages} onClick={onNextPage}>Siguiente</button>
        </nav>
      </section>
    </>
  );
}
