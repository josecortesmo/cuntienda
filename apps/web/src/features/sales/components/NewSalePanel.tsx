import type { Dispatch, ReactElement, SetStateAction } from 'react';
import { Alert, EmptyState, Icon, Select, Spinner } from '../../../shared/ui';
import { formatMoney } from '../../../shared/utils';
import { maskNote } from '../../../shared/input';
import { MAX_NOTE_LENGTH, MAX_QUANTITY } from '../model/validation';
import { PAYMENT_OPTIONS } from '../model/payment';
import type { PaymentMethod, Product } from '../../../shared/types';

export type CartLine = { product: Product; quantity: number };
export type QuantityDraft = { productId: string; value: string };

export function NewSalePanel({
  search,
  onSearchChange,
  results,
  searching,
  cart,
  quantityDraft,
  setQuantityDraft,
  onAddToCart,
  onRemoveLine,
  onCommitQuantity,
  onStepQuantity,
  paymentMethod,
  onPaymentMethodChange,
  note,
  onNoteChange,
  visibleError,
  saving,
  total,
  onRequestSale,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  results: Product[];
  searching: boolean;
  cart: CartLine[];
  quantityDraft: QuantityDraft | null;
  setQuantityDraft: Dispatch<SetStateAction<QuantityDraft | null>>;
  onAddToCart: (product: Product) => void;
  onRemoveLine: (productId: string) => void;
  onCommitQuantity: (productId: string) => void;
  onStepQuantity: (line: CartLine, delta: number) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  note: string;
  onNoteChange: (value: string) => void;
  visibleError: string | null;
  saving: boolean;
  total: number;
  onRequestSale: () => void;
}): ReactElement {
  return (
    <div className="sale-layout">
      <section className="card">
        <header className="card-head">
          <h2>Agregar productos</h2>
          <span className="muted small">{searching ? 'Buscando…' : `${results.length} resultados`}</span>
        </header>

        <label className="search">
          <span className="sr-only">Buscar producto para vender</span>
          <input
            type="search"
            placeholder="Buscar producto por nombre o SKU…"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>

        {results.length === 0 ? (
          <EmptyState title="Sin resultados" description="Prueba con otro nombre o SKU." />
        ) : (
          <ul className="list list-scroll">
            {results.map((product) => (
              <li className="list-row" key={product.id}>
                <div>
                  <p className="list-title">{product.name}</p>
                  <p className="small">
                    <span className="muted">{product.sku} · </span>
                    {product.stock === 0 ? (
                      <span className="stock-out">stock 0 · Agotado</span>
                    ) : product.lowStock ? (
                      <span className="stock-low">stock {product.stock} · Bajo</span>
                    ) : (
                      <span className="muted">stock {product.stock}</span>
                    )}
                  </p>
                </div>
                <div className="row-inline">
                  <strong>{formatMoney(product.price)}</strong>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onAddToCart(product)}
                    disabled={product.stock <= 0}
                  >
                    Agregar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <header className="card-head">
          <h2>Venta actual</h2>
          <span className="muted small">{cart.length} línea{cart.length === 1 ? '' : 's'}</span>
        </header>

        {cart.length === 0 ? (
          <EmptyState title="Carrito vacío" description="Agrega productos desde la izquierda." />
        ) : (
          <ul className="list list-scroll">
            {cart.map((line) => (
              <li className="list-row" key={line.product.id}>
                <div>
                  <p className="list-title">{line.product.name}</p>
                  <p className="muted small">
                    {formatMoney(line.product.price)} c/u · máx. {line.product.stock}
                  </p>
                  {line.quantity > line.product.stock && (
                    <p className="field-error">
                      Stock insuficiente: disponible {line.product.stock}.
                    </p>
                  )}
                </div>
                <div className="row-inline">
                  <div className="stepper">
                    <button
                      type="button"
                      onClick={() => onStepQuantity(line, -1)}
                      aria-label={`Quitar una unidad de ${line.product.name}`}
                    >
                      <Icon name="remove" size={16} />
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={
                        quantityDraft?.productId === line.product.id
                          ? quantityDraft.value
                          : String(line.quantity)
                      }
                      onFocus={() => setQuantityDraft({
                        productId: line.product.id,
                        value: String(line.quantity),
                      })}
                      onChange={(event) => setQuantityDraft({
                        productId: line.product.id,
                        value: event.target.value.replace(/\D/g, '').slice(0, 3),
                      })}
                      onBlur={() => onCommitQuantity(line.product.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          event.currentTarget.blur();
                        }
                        if (event.key === 'Escape') setQuantityDraft(null);
                      }}
                      aria-label={`Cantidad de ${line.product.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => onStepQuantity(line, 1)}
                      disabled={line.quantity >= Math.min(MAX_QUANTITY, line.product.stock)}
                      aria-label={`Agregar una unidad de ${line.product.name}`}
                    >
                      <Icon name="add" size={16} />
                    </button>
                  </div>
                  <strong className="mono">{formatMoney(Number(line.product.price) * line.quantity)}</strong>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onRemoveLine(line.product.id)}
                    aria-label={`Quitar ${line.product.name} de la venta`}
                    title="Quitar de la venta"
                  >
                    <Icon name="close" size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <Select
          id="sale-payment"
          label="Método de pago"
          value={paymentMethod}
          onChange={onPaymentMethodChange}
          options={PAYMENT_OPTIONS}
          required
        />

        <label className="field">
          <span>Nota (opcional)</span>
          <input
            value={note}
            onChange={(event) => onNoteChange(maskNote(event.target.value, MAX_NOTE_LENGTH))}
            maxLength={MAX_NOTE_LENGTH}
            placeholder="Ej. cliente frecuente, observación…"
          />
          <span className="muted small">{note.length}/{MAX_NOTE_LENGTH}</span>
        </label>

        {visibleError && <Alert tone="error">{visibleError}</Alert>}

        <div className="sale-total">
          <span>Total</span>
          <strong>{formatMoney(total)}</strong>
        </div>

        <button
          type="button"
          className="btn btn-gold btn-block"
          onClick={onRequestSale}
          disabled={saving}
        >
          {saving ? <><Spinner /> Registrando…</> : 'Registrar venta'}
        </button>
      </section>
    </div>
  );
}
