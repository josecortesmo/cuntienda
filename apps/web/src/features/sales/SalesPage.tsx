import { useEffect, useState, type ReactElement } from 'react';
import { ApiError, api } from '../../shared/api/client';
import {
  Alert,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  FilterBar,
  SearchField,
  Select,
  Spinner,
  useToast,
} from '../../shared/ui';
import { formatDateTime, formatMoney, formatNumber } from '../../shared/lib';
import { normalizeWhitespace } from '../../shared/validation';
import { maskNote } from '../../shared/inputMasks';
import {
  MAX_DISTINCT_PRODUCTS,
  MAX_NOTE_LENGTH,
  MAX_QUANTITY,
  validateSale,
} from './validation';
import { PAYMENT_OPTIONS, paymentMethodLabel } from './payment';
import { countUnits, summarizeSaleProducts } from './summary';
import type {
  AuthUser,
  Indicators,
  PaymentMethod,
  Product,
  Sale,
  SaleItem,
  SaleListItem,
  UserItem,
} from '../../shared/types';

type CartLine = { product: Product; quantity: number };

export function SalesPage({ user }: { user: AuthUser }): ReactElement {
  const notify = useToast();
  const isAdmin = user.role === 'ADMIN';
  const [tab, setTab] = useState<'new' | 'history'>('new');

  // --- Nueva venta ---
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [quantityDraft, setQuantityDraft] = useState<{ productId: string; value: string } | null>(null);
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saleError, setSaleError] = useState<string | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // --- Historial ---
  const [sales, setSales] = useState<SaleListItem[]>([]);
  const [saleItems, setSaleItems] = useState<Record<string, SaleItem[]>>({});
  const [salesTotal, setSalesTotal] = useState(0);
  const [salesAmount, setSalesAmount] = useState('0.00');
  const [salesPage, setSalesPage] = useState(1);
  const [salesPages, setSalesPages] = useState(1);
  const [indicators, setIndicators] = useState<Indicators | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [appliedHistorySearch, setAppliedHistorySearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [sellerFilter, setSellerFilter] = useState<string>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sellers, setSellers] = useState<UserItem[]>([]);
  const [detail, setDetail] = useState<Sale | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (tab !== 'new') return;
    const timer = window.setTimeout(() => {
      let active = true;
      setSearching(true);
      api.products
        .list({ search: search.trim() || undefined, isActive: true, limit: 12, sortBy: 'name', sortOrder: 'asc' })
        .then((result) => {
          if (active) setResults(result.data);
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
      return () => {
        active = false;
      };
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search, tab]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedHistorySearch(historySearch.trim());
      setSalesPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [historySearch]);

  useEffect(() => {
    if (tab !== 'history' || !isAdmin) return;
    let active = true;

    api.users
      .list({ limit: 100 })
      .then((result) => {
        if (active) setSellers(result.data);
      })
      .catch(() => {
        if (active) setSellers([]);
      });

    return () => {
      active = false;
    };
  }, [tab, isAdmin]);

  useEffect(() => {
    if (tab !== 'history' || !isAdmin) return;
    let active = true;

    async function load(): Promise<void> {
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const from = fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined;
        const to = toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : undefined;
        const [list, stats] = await Promise.all([
          api.sales.list({
            page: salesPage,
            limit: 10,
            search: appliedHistorySearch || undefined,
            paymentMethod: paymentFilter === 'all' ? undefined : paymentFilter,
            userId: sellerFilter === 'all' ? undefined : sellerFilter,
            from,
            to,
          }),
          api.sales.indicators({ groupBy: 'day', topLimit: 5 }),
        ]);
        const entries = await Promise.all(
          list.data.map(async (sale): Promise<[string, SaleItem[]]> => {
            try {
              const full = await api.sales.findOne(sale.id);
              return [sale.id, full.items];
            } catch {
              return [sale.id, []];
            }
          }),
        );
        if (!active) return;
        setSaleItems(Object.fromEntries(entries));
        setSales(list.data);
        setSalesTotal(list.totals.count);
        setSalesAmount(list.totals.amount);
        setSalesPages(list.meta.totalPages || 1);
        setIndicators(stats);
      } catch (err) {
        if (active) setHistoryError(err instanceof ApiError ? err.message : 'No se pudo cargar el historial');
      } finally {
        if (active) setHistoryLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [tab, isAdmin, salesPage, appliedHistorySearch, paymentFilter, sellerFilter, fromDate, toDate]);

  function addToCart(product: Product): void {
    setSaleError(null);
    if (product.stock <= 0) {
      notify('error', 'Ese producto no tiene stock disponible.');
      return;
    }
    if (
      cart.length >= MAX_DISTINCT_PRODUCTS &&
      !cart.some((line) => line.product.id === product.id)
    ) {
      notify('error', `Máximo ${MAX_DISTINCT_PRODUCTS} productos distintos por venta.`);
      return;
    }
    setCart((lines) => {
      const existing = lines.find((line) => line.product.id === product.id);
      if (existing) {
        return lines.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: Math.min(line.product.stock, MAX_QUANTITY, line.quantity + 1) }
            : line,
        );
      }
      return [...lines, { product, quantity: 1 }];
    });
  }

  function setQuantity(productId: string, quantity: number): void {
    setSaleError(null);
    setCart((lines) =>
      lines
        .map((line) =>
          line.product.id === productId
            ? { ...line, quantity: quantity <= 0 ? 0 : Math.min(quantity, MAX_QUANTITY) }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  function removeLine(productId: string): void {
    setSaleError(null);
    setCart((lines) => lines.filter((line) => line.product.id !== productId));
    setQuantityDraft((draft) => (draft?.productId === productId ? null : draft));
  }

  function commitQuantity(productId: string): void {
    if (!quantityDraft || quantityDraft.productId !== productId) return;
    const parsed = Number(quantityDraft.value);
    setQuantityDraft(null);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    setQuantity(productId, parsed);
  }

  function stepQuantity(productId: string, delta: number): void {
    const line = cart.find((item) => item.product.id === productId);
    if (!line) return;
    const base =
      quantityDraft?.productId === productId
        ? Number(quantityDraft.value) || line.quantity
        : line.quantity;
    setQuantityDraft(null);
    setQuantity(productId, base + delta);
  }

  const total = cart.reduce((sum, line) => sum + Number(line.product.price) * line.quantity, 0);
  const validationError = validateSale(
    cart.map((line) => ({
      productId: line.product.id,
      productName: line.product.name,
      availableStock: line.product.stock,
      quantity: line.quantity,
    })),
    note,
  );
  const visibleSaleError = (submitAttempted && validationError) || saleError;

  function requestSale(): void {
    setSubmitAttempted(true);
    setSaleError(null);
    if (validationError) return;
    setConfirming(true);
  }

  async function confirmSale(): Promise<void> {
    setSaving(true);
    try {
      await api.sales.create({
        items: cart.map((line) => ({ productId: line.product.id, quantity: line.quantity })),
        note: normalizeWhitespace(note) || undefined,
        paymentMethod,
      });
      notify('success', 'Venta registrada.');
      setConfirming(false);
      setCart([]);
      setNote('');
      setPaymentMethod('CASH');
      setSearch('');
      setSubmitAttempted(false);
      if (isAdmin) {
        setSalesPage(1);
      }
    } catch (err) {
      setSaleError(err instanceof ApiError ? err.message : 'No se pudo registrar la venta');
      setConfirming(false);
    } finally {
      setSaving(false);
    }
  }

  async function openDetail(id: string): Promise<void> {
    setDetailLoading(true);
    try {
      const sale = await api.sales.findOne(id);
      setDetail(sale);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'No se pudo abrir la venta');
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Mostrador</p>
          <h1>Ventas</h1>
          <p className="muted">Registra una venta o consulta el historial.</p>
        </div>
        <div className="page-actions">
          <div className="tabs" role="tablist" aria-label="Secciones de ventas">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'new'}
              className={tab === 'new' ? 'tab is-active' : 'tab'}
              onClick={() => setTab('new')}
            >
              Nueva venta
            </button>
            {isAdmin && (
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'history'}
                className={tab === 'history' ? 'tab is-active' : 'tab'}
                onClick={() => setTab('history')}
              >
                Historial
              </button>
            )}
          </div>
        </div>
      </header>

      {tab === 'new' && (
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
                onChange={(event) => setSearch(event.target.value)}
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
                        onClick={() => addToCart(product)}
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
                          onClick={() => stepQuantity(line.product.id, -1)}
                          aria-label={`Quitar una unidad de ${line.product.name}`}
                        >
                          −
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={
                            quantityDraft?.productId === line.product.id
                              ? quantityDraft.value
                              : String(line.quantity)
                          }
                          onFocus={() =>
                            setQuantityDraft({
                              productId: line.product.id,
                              value: String(line.quantity),
                            })
                          }
                          onChange={(event) =>
                            setQuantityDraft({
                              productId: line.product.id,
                              value: event.target.value.replace(/\D/g, '').slice(0, 3),
                            })
                          }
                          onBlur={() => commitQuantity(line.product.id)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault();
                              event.currentTarget.blur();
                            }
                            if (event.key === 'Escape') {
                              setQuantityDraft(null);
                            }
                          }}
                          aria-label={`Cantidad de ${line.product.name}`}
                        />
                        <button
                          type="button"
                          onClick={() => stepQuantity(line.product.id, 1)}
                          disabled={line.quantity >= Math.min(MAX_QUANTITY, line.product.stock)}
                          aria-label={`Agregar una unidad de ${line.product.name}`}
                        >
                          +
                        </button>
                      </div>
                      <strong className="mono">{formatMoney(Number(line.product.price) * line.quantity)}</strong>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => removeLine(line.product.id)}
                        aria-label={`Quitar ${line.product.name} de la venta`}
                        title="Quitar de la venta"
                      >
                        ✕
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
              onChange={setPaymentMethod}
              options={PAYMENT_OPTIONS}
              required
            />

            <label className="field">
              <span>Nota (opcional)</span>
              <input
                value={note}
                onChange={(event) => setNote(maskNote(event.target.value, MAX_NOTE_LENGTH))}
                maxLength={MAX_NOTE_LENGTH}
                placeholder="Ej. cliente frecuente, observación…"
              />
              <span className="muted small">{note.length}/{MAX_NOTE_LENGTH}</span>
            </label>

            {!confirming && visibleSaleError && <Alert tone="error">{visibleSaleError}</Alert>}

            <div className="sale-total">
              <span>Total</span>
              <strong>{formatMoney(total)}</strong>
            </div>

            <button
              type="button"
              className="btn btn-gold btn-block"
              onClick={requestSale}
              disabled={saving}
            >
              {saving ? <><Spinner /> Registrando…</> : 'Registrar venta'}
            </button>
          </section>
        </div>
      )}

      {tab === 'history' && isAdmin && (
        <>
          {historyError && <p className="form-error" role="alert">{historyError}</p>}

          <section className="kpis">
            <article className="kpi">
              <p className="kpi-label">Tickets</p>
              <p className="kpi-value">{formatNumber(salesTotal)}</p>
            </article>
            <article className="kpi">
              <p className="kpi-label">Monto total</p>
              <p className="kpi-value">{formatMoney(salesAmount)}</p>
            </article>
            <article className="kpi">
              <p className="kpi-label">Ticket promedio</p>
              <p className="kpi-value">
                {salesTotal > 0 ? formatMoney(Number(salesAmount) / salesTotal) : formatMoney(0)}
              </p>
            </article>
          </section>

          <FilterBar>
            <SearchField
              id="sales-history-search"
              label="Buscar en ventas"
              value={historySearch}
              onChange={setHistorySearch}
              placeholder="Producto, SKU o vendedor…"
            />
            <label className="checkbox">
              <span className="sr-only">Método de pago</span>
              <select
                aria-label="Filtrar por método de pago"
                value={paymentFilter}
                onChange={(event) => {
                  setPaymentFilter(event.target.value as 'all' | PaymentMethod);
                  setSalesPage(1);
                }}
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
                onChange={(event) => {
                  setSellerFilter(event.target.value);
                  setSalesPage(1);
                }}
              >
                <option value="all">Todos los vendedores</option>
                {sellers.map((seller) => (
                  <option key={seller.id} value={seller.id}>{seller.fullName}</option>
                ))}
              </select>
            </label>
            <label className="filter-date">
              <span>Desde</span>
              <input
                type="date"
                value={fromDate}
                onChange={(event) => {
                  setFromDate(event.target.value);
                  setSalesPage(1);
                }}
              />
            </label>
            <label className="filter-date">
              <span>Hasta</span>
              <input
                type="date"
                value={toDate}
                onChange={(event) => {
                  setToDate(event.target.value);
                  setSalesPage(1);
                }}
              />
            </label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setHistorySearch('');
                setAppliedHistorySearch('');
                setPaymentFilter('all');
                setSellerFilter('all');
                setFromDate('');
                setToDate('');
                setSalesPage(1);
              }}
            >
              Limpiar
            </Button>
          </FilterBar>

          <section className="card">
            <header className="card-head">
              <h2>Últimas ventas</h2>
              {historyLoading && <Spinner />}
            </header>

            {!historyLoading && sales.length === 0 ? (
              <EmptyState
                title="Sin ventas"
                description={
                  appliedHistorySearch ||
                  paymentFilter !== 'all' ||
                  sellerFilter !== 'all' ||
                  fromDate ||
                  toDate
                    ? 'No hay ventas para los filtros aplicados.'
                    : 'Aún no se ha registrado ninguna venta.'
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
                            title={(saleItems[sale.id] ?? [])
                              .map((item) => `${item.productName} ×${item.quantity}`)
                              .join(', ')}
                          >
                            {summarizeSaleProducts(saleItems[sale.id] ?? [])}
                          </span>
                        </td>
                        <td>{paymentMethodLabel(sale.paymentMethod)}</td>
                        <td className="num">{formatMoney(sale.total)}</td>
                        <td className="actions-col">
                          <button type="button" className="link-btn" onClick={() => void openDetail(sale.id)}>
                            Ver
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <nav className="pager" aria-label="Paginación de ventas">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={salesPage <= 1}
                onClick={() => setSalesPage((value) => Math.max(1, value - 1))}
              >
                Anterior
              </button>
              <span className="muted small">
                Página {salesPage} de {salesPages}
              </span>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={salesPage >= salesPages}
                onClick={() => setSalesPage((value) => Math.min(salesPages, value + 1))}
              >
                Siguiente
              </button>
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
      )}

      {confirming && (
        <ConfirmDialog
          title="Confirmar venta"
          confirmLabel="Registrar venta"
          confirmVariant="primary"
          loading={saving}
          onConfirm={() => void confirmSale()}
          onClose={() => setConfirming(false)}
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
              <p className="muted small">
                Método de pago: {paymentMethodLabel(paymentMethod)}
              </p>
              {note.trim() && <p className="muted small">Nota: {note.trim()}</p>}
            </>
          }
        />
      )}

      {detailLoading && <p className="muted"><Spinner /> Abriendo venta…</p>}

      {detail && (
        <Dialog
          title="Detalle de venta"
          onClose={() => setDetail(null)}
          footer={
            <button type="button" className="btn btn-ghost" onClick={() => setDetail(null)}>
              Cerrar
            </button>
          }
        >
          <p className="muted small">
            Venta #{detail.id.slice(0, 8)} · {formatDateTime(detail.createdAt)}
          </p>
          <p className="muted small">
            Vendedor: {detail.userName ?? '—'} · Pago: {paymentMethodLabel(detail.paymentMethod)}
          </p>
          <div className="table-wrap">
            <table className="table table-compact">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th className="num">Cantidad</th>
                  <th className="num">Precio unit.</th>
                  <th className="num">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {detail.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <p className="list-title">{item.productName}</p>
                      <p className="muted small">SKU {item.productSku}</p>
                    </td>
                    <td className="num">{item.quantity}</td>
                    <td className="num">{formatMoney(item.unitPrice)}</td>
                    <td className="num">{formatMoney(item.subtotal)}</td>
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
          <p className="sale-total">
            <span>Total</span>
            <strong>{formatMoney(detail.total)}</strong>
          </p>
        </Dialog>
      )}
    </div>
  );
}
