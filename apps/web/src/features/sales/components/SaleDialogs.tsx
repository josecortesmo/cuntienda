import type { ReactElement } from 'react';
import { Alert, Button, ConfirmDialog, Dialog, StatusBadge } from '../../../shared/ui';
import { formatDateTime, formatMoney } from '../../../shared/utils';
import { maskNote } from '../../../shared/input';
import { countUnits } from '../model/summary';
import { paymentMethodLabel } from '../model/payment';
import type { PaymentMethod, Sale, SaleItem, SaleListItem } from '../../../shared/types';
import type { CartLine } from './NewSalePanel';

const VOID_REASON_MAX = 200;

export function SaleDialogs({
  confirming,
  saving,
  onConfirmSale,
  onCloseConfirm,
  cart,
  total,
  paymentMethod,
  note,
  voiding,
  onCloseVoid,
  onConfirmVoid,
  voidReason,
  onVoidReasonChange,
  voidBusy,
  voidError,
  detailLoading,
  detail,
  onCloseDetail,
}: {
  confirming: boolean;
  saving: boolean;
  onConfirmSale: () => void;
  onCloseConfirm: () => void;
  cart: CartLine[];
  total: number;
  paymentMethod: PaymentMethod;
  note: string;
  voiding: SaleListItem | null;
  onCloseVoid: () => void;
  onConfirmVoid: (sale: SaleListItem) => void;
  voidReason: string;
  onVoidReasonChange: (value: string) => void;
  voidBusy: boolean;
  voidError: string | null;
  detailLoading: boolean;
  detail: (Sale & { items: SaleItem[] }) | null;
  onCloseDetail: () => void;
}): ReactElement {
  return (
    <>
      {voiding && (
        <Dialog
          title="Anular venta"
          onClose={onCloseVoid}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={onCloseVoid}>Cancelar</button>
              <Button variant="danger" loading={voidBusy} onClick={() => onConfirmVoid(voiding)}>
                Anular venta
              </Button>
            </>
          }
        >
          <p>
            Se anulará la venta del <strong>{formatDateTime(voiding.createdAt)}</strong> por{' '}
            <strong>{formatMoney(voiding.total)}</strong>. Se repondrá el stock de los productos.
          </p>
          <label className="field">
            <span>Motivo (opcional)</span>
            <input
              value={voidReason}
              onChange={(event) => onVoidReasonChange(maskNote(event.target.value, VOID_REASON_MAX))}
              maxLength={VOID_REASON_MAX}
              placeholder="Ej. cliente desistió, error de registro…"
            />
            <span className="muted small">{voidReason.length}/{VOID_REASON_MAX}</span>
          </label>
          {voidError && <Alert tone="error">{voidError}</Alert>}
        </Dialog>
      )}

      {confirming && (
        <ConfirmDialog
          title="Confirmar venta"
          confirmLabel="Registrar venta"
          confirmVariant="primary"
          loading={saving}
          onConfirm={onConfirmSale}
          onClose={onCloseConfirm}
          message={
            <>
              <p>¿Seguro que deseas registrar esta venta?</p>
              <ul className="list">
                {cart.map((line) => (
                  <li className="list-row" key={line.product.id}>
                    <span>{line.quantity} × {line.product.name}</span>
                    <strong>{formatMoney(Number(line.product.price) * line.quantity)}</strong>
                  </li>
                ))}
              </ul>
              <div className="sale-total">
                <span>Total</span>
                <strong>{formatMoney(total)}</strong>
              </div>
              <p className="muted small">Método de pago: {paymentMethodLabel(paymentMethod)}</p>
              {note.trim() && <p className="muted small">Nota: {note.trim()}</p>}
            </>
          }
        />
      )}

      {detailLoading && <p className="muted"><span className="spinner" aria-hidden="true" /> Abriendo venta…</p>}

      {detail && (
        <Dialog
          title="Detalle de venta"
          wide
          onClose={onCloseDetail}
          footer={<button type="button" className="btn btn-ghost" onClick={onCloseDetail}>Cerrar</button>}
        >
          {detail.voided && (
            <div className="void-banner" role="status">
              <div className="row-inline row-wrap">
                <StatusBadge tone="bad">Venta anulada</StatusBadge>
                {detail.refundCode && <span className="mono small">Devolución {detail.refundCode}</span>}
              </div>
              <p>
                Esta venta fue anulada y el stock de sus productos fue repuesto. Abajo se conserva
                toda la información original de la venta.
              </p>
            </div>
          )}

          <div className="detail-grid">
            <div className="detail-item">
              <p className="detail-label">Venta</p>
              <p className="detail-value mono">#{detail.id.slice(0, 8)}</p>
            </div>
            <div className="detail-item">
              <p className="detail-label">Fecha</p>
              <p className="detail-value">{formatDateTime(detail.createdAt)}</p>
            </div>
            <div className="detail-item">
              <p className="detail-label">Vendedor</p>
              <p className="detail-value">{detail.userName ?? '—'}</p>
            </div>
            <div className="detail-item">
              <p className="detail-label">Pago</p>
              <p className="detail-value">{paymentMethodLabel(detail.paymentMethod)}</p>
            </div>
            <div className="detail-item">
              <p className="detail-label">Estado</p>
              <p className="detail-value">
                <StatusBadge tone={detail.voided ? 'bad' : 'ok'}>{detail.voided ? 'Anulada' : 'Vigente'}</StatusBadge>
              </p>
            </div>
            {detail.voided && detail.refundCode && (
              <div className="detail-item">
                <p className="detail-label">Devolución</p>
                <p className="detail-value mono">{detail.refundCode}</p>
              </div>
            )}
          </div>

          <div className="table-wrap">
            <table className="table table-compact">
              <thead>
                <tr><th>Producto</th><th className="num">Cantidad</th><th className="num">Precio unit.</th><th className="num">Subtotal</th></tr>
              </thead>
              <tbody>
                {detail.items.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Producto">
                      <p className="list-title">{item.productName}</p>
                      <p className="muted small">SKU {item.productSku}</p>
                    </td>
                    <td className="num" data-label="Cantidad">{item.quantity}</td>
                    <td className="num" data-label="Precio unit.">{formatMoney(item.unitPrice)}</td>
                    <td className="num" data-label="Subtotal">{formatMoney(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">
            {detail.items.length} producto{detail.items.length === 1 ? '' : 's'} ·{' '}
            {countUnits(detail.items)} unidad{countUnits(detail.items) === 1 ? '' : 'es'}
          </p>
          {detail.note && <p className="muted small">Nota: {detail.note}</p>}
          <p className="sale-total"><span>Total</span><strong>{formatMoney(detail.total)}</strong></p>
        </Dialog>
      )}
    </>
  );
}
