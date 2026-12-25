import { useEffect, useState, type ReactElement } from 'react';
import { ApiError } from '../../../shared/api/http';
import { salesApi } from '../api';
import { useToast } from '../../../shared/ui';
import { normalizeWhitespace } from '../../../shared/validation';
import {
  MAX_DISTINCT_PRODUCTS,
  MAX_QUANTITY,
  validateSale,
} from '../model/validation';
import { NewSalePanel, type CartLine, type QuantityDraft } from '../components/NewSalePanel';
import { RefundsPanel } from '../components/RefundsPanel';
import { SaleDialogs } from '../components/SaleDialogs';
import { SalesHistoryPanel } from '../components/SalesHistoryPanel';
import { useProductSearch } from '../hooks/useProductSearch';
import { useRefunds } from '../hooks/useRefunds';
import { useSalesHistory } from '../hooks/useSalesHistory';
import type { AuthUser, PaymentMethod, Product, Sale, SaleListItem } from '../../../shared/types';

export function SalesPage({ user }: { user: AuthUser }): ReactElement {
  const notify = useToast();
  const isAdmin = user.role === 'ADMIN';
  const [tab, setTab] = useState<'new' | 'history' | 'refunds'>('new');

  // --- Nueva venta ---
  const [search, setSearch] = useState('');
  const { results, searching } = useProductSearch(search, tab === 'new');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [quantityDraft, setQuantityDraft] = useState<QuantityDraft | null>(null);
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saleError, setSaleError] = useState<string | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // --- Historial ---
  const [salesPage, setSalesPage] = useState(1);
  const [historySearch, setHistorySearch] = useState('');
  const [appliedHistorySearch, setAppliedHistorySearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [sellerFilter, setSellerFilter] = useState<string>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [detail, setDetail] = useState<Sale | null>(null);
  const [historyReloadKey, setHistoryReloadKey] = useState(0);
  const [voiding, setVoiding] = useState<SaleListItem | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidBusy, setVoidBusy] = useState(false);
  const [voidError, setVoidError] = useState<string | null>(null);

  const [refundsPage, setRefundsPage] = useState(1);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedHistorySearch(historySearch.trim());
      setSalesPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [historySearch]);

  const history = useSalesHistory({
    active: tab === 'history',
    isAdmin,
    page: salesPage,
    search: appliedHistorySearch,
    paymentFilter,
    sellerFilter,
    fromDate,
    toDate,
    reloadKey: historyReloadKey,
  });
  const refundData = useRefunds({
    active: tab === 'refunds',
    isAdmin,
    page: refundsPage,
    reloadKey: historyReloadKey,
  });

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
      await salesApi.create({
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
      const sale = await salesApi.findOne(id);
      setDetail(sale);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'No se pudo abrir la venta');
    } finally {
      setDetailLoading(false);
    }
  }

  function openVoid(sale: SaleListItem): void {
    setVoidReason('');
    setVoidError(null);
    setVoiding(sale);
  }

  async function confirmVoid(): Promise<void> {
    if (!voiding) return;
    setVoidBusy(true);
    setVoidError(null);
    try {
      const result = await salesApi.voidSale(voiding.id, voidReason);
      notify('success', `Venta anulada (${result.code}).`);
      setVoiding(null);
      setHistoryReloadKey((key) => key + 1);
    } catch (err) {
      setVoidError(err instanceof ApiError ? err.message : 'No se pudo anular la venta');
    } finally {
      setVoidBusy(false);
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
            {isAdmin && (
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'refunds'}
                className={tab === 'refunds' ? 'tab is-active' : 'tab'}
                onClick={() => setTab('refunds')}
              >
                Devoluciones
              </button>
            )}
          </div>
        </div>
      </header>

      {tab === 'new' && (
        <NewSalePanel
          search={search}
          onSearchChange={setSearch}
          results={results}
          searching={searching}
          cart={cart}
          quantityDraft={quantityDraft}
          setQuantityDraft={setQuantityDraft}
          onAddToCart={addToCart}
          onRemoveLine={removeLine}
          onCommitQuantity={commitQuantity}
          onStepQuantity={stepQuantity}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          note={note}
          onNoteChange={setNote}
          visibleError={!confirming ? visibleSaleError : null}
          saving={saving}
          total={total}
          onRequestSale={requestSale}
        />
      )}

      {tab === 'history' && isAdmin && (
        <SalesHistoryPanel
          error={history.error}
          total={history.total}
          amount={history.amount}
          paymentTotals={history.paymentTotals}
          allPayments={history.allPayments}
          search={historySearch}
          onSearchChange={setHistorySearch}
          paymentFilter={paymentFilter}
          onPaymentFilterChange={(value) => {
            setPaymentFilter(value);
            setSalesPage(1);
          }}
          sellerFilter={sellerFilter}
          onSellerFilterChange={(value) => {
            setSellerFilter(value);
            setSalesPage(1);
          }}
          sellers={history.sellers}
          fromDate={fromDate}
          onFromDateChange={(value) => {
            setFromDate(value);
            setSalesPage(1);
          }}
          toDate={toDate}
          onToDateChange={(value) => {
            setToDate(value);
            setSalesPage(1);
          }}
          onClearFilters={() => {
            setHistorySearch('');
            setAppliedHistorySearch('');
            setPaymentFilter('all');
            setSellerFilter('all');
            setFromDate('');
            setToDate('');
            setSalesPage(1);
          }}
          loading={history.loading}
          sales={history.sales}
          saleItems={history.saleItems}
          page={salesPage}
          pages={history.pages}
          onPreviousPage={() => setSalesPage((value) => Math.max(1, value - 1))}
          onNextPage={() => setSalesPage((value) => Math.min(history.pages, value + 1))}
          onOpenDetail={(id) => { void openDetail(id); }}
          onVoid={openVoid}
          indicators={history.indicators}
        />
      )}

      {tab === 'refunds' && isAdmin && (
        <RefundsPanel
          error={refundData.error}
          total={refundData.totals.count}
          amount={refundData.totals.amount}
          loading={refundData.loading}
          refunds={refundData.refunds}
          refundItems={refundData.refundItems}
          page={refundsPage}
          pages={refundData.pages}
          onPreviousPage={() => setRefundsPage((value) => Math.max(1, value - 1))}
          onNextPage={() => setRefundsPage((value) => Math.min(refundData.pages, value + 1))}
          onOpenSale={(id) => { void openDetail(id); }}
        />
      )}

      <SaleDialogs
        confirming={confirming}
        saving={saving}
        onConfirmSale={() => { void confirmSale(); }}
        onCloseConfirm={() => setConfirming(false)}
        cart={cart}
        total={total}
        paymentMethod={paymentMethod}
        note={note}
        voiding={voiding}
        onCloseVoid={() => setVoiding(null)}
        onConfirmVoid={() => { void confirmVoid(); }}
        voidReason={voidReason}
        onVoidReasonChange={setVoidReason}
        voidBusy={voidBusy}
        voidError={voidError}
        detailLoading={detailLoading}
        detail={detail}
        onCloseDetail={() => setDetail(null)}
      />
    </div>
  );
}
