import { useEffect, useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { ApiError, api } from '../../shared/api/client';
import {
  Alert,
  Button,
  ConfirmDialog,
  DataTable,
  Dialog,
  FilterBar,
  NumberField,
  PageHeader,
  Pagination,
  SearchField,
  StatusBadge,
  TextField,
  useToast,
  type DataColumn,
} from '../../shared/ui';
import { canManageProducts, formatMoney, formatNumber } from '../../shared/lib';
import {
  LIMITS,
  validateAmountField,
  validateIntegerField,
  validateProductName,
  validateSku,
} from '../../shared/validation';
import { maskProductName, maskSku } from '../../shared/inputMasks';
import type { AuthUser, Product } from '../../shared/types';

/**
 * Productos e inventario — dueño: Elizabeth.
 * Contrato: GET/POST /products, GET/PATCH/DELETE /products/:id, GET /products/low-stock.
 */

type FormState = {
  sku: string;
  name: string;
  cost: string;
  price: string;
  stock: string;
  minStock: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;

type ProductPayload = {
  sku: string;
  name: string;
  cost: number;
  price: number;
  stock: number;
  minStock: number;
};

const emptyForm: FormState = { sku: '', name: '', cost: '', price: '', stock: '', minStock: '' };

export function ProductsPage({ user }: { user: AuthUser }): ReactElement {
  const canManage = canManageProducts(user);
  const notify = useToast();

  const [rows, setRows] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('active');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [reactivating, setReactivating] = useState<Product | null>(null);
  const [reactivatingBusy, setReactivatingBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAppliedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const result = await api.products.list({
          page,
          limit: 20,
          search: appliedSearch || undefined,
          isActive: status === 'all' ? undefined : status === 'active',
          lowStock: lowStockOnly || undefined,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        });
        if (!active) return;
        setRows(result.data);
        setTotal(result.meta.total);
        setTotalPages(result.meta.totalPages || 1);
      } catch (err) {
        if (active) setError(err instanceof ApiError ? err.message : 'No se pudieron cargar los productos');
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [page, appliedSearch, status, lowStockOnly, reloadKey]);

  const columns = useMemo<Array<DataColumn<Product>>>(() => [
    { key: 'sku', header: 'SKU', render: (row) => <span className="mono">{row.sku}</span> },
    { key: 'name', header: 'Producto', render: (row) => row.name },
    { key: 'cost', header: 'Costo', align: 'right', render: (row) => formatMoney(row.cost) },
    { key: 'price', header: 'Precio', align: 'right', render: (row) => formatMoney(row.price) },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      render: (row) => {
        if (row.stock === 0) return <StatusBadge tone="bad">0 · Agotado</StatusBadge>;
        if (row.lowStock) return <StatusBadge tone="warn">{row.stock}</StatusBadge>;
        return <span>{row.stock}</span>;
      },
    },
    { key: 'minStock', header: 'Mín.', align: 'right', render: (row) => row.minStock },
    {
      key: 'status',
      header: 'Estado',
      render: (row) => (
        <StatusBadge tone={row.isActive ? 'ok' : 'off'}>
          {row.isActive ? 'Activo' : 'Inactivo'}
        </StatusBadge>
      ),
    },
  ], []);

  function openCreate(): void {
    setForm(emptyForm);
    setErrors({});
    setCreating(true);
  }

  function openEdit(product: Product): void {
    setForm({
      sku: product.sku,
      name: product.name,
      cost: product.cost,
      price: product.price,
      stock: String(product.stock),
      minStock: String(product.minStock),
    });
    setErrors({});
    setEditing(product);
  }

  function closeForm(): void {
    setCreating(false);
    setEditing(null);
    setSaving(false);
  }

  function validate(): { payload: ProductPayload | null; errors: FormErrors } {
    const next: FormErrors = {};

    const sku = validateSku(form.sku);
    if (sku.error) next.sku = sku.error;
    const name = validateProductName(form.name);
    if (name.error) next.name = name.error;
    const cost = validateAmountField(form.cost);
    if (cost.error) next.cost = cost.error;
    const price = validateAmountField(form.price);
    if (price.error) next.price = price.error;
    const stock = validateIntegerField(form.stock, 'El stock', LIMITS.stockMax);
    if (stock.error) next.stock = stock.error;
    const minStock = validateIntegerField(form.minStock, 'El stock mínimo', LIMITS.stockMax);
    if (minStock.error) next.minStock = minStock.error;

    if (
      sku.value === null ||
      name.value === null ||
      cost.value === null ||
      price.value === null ||
      stock.value === null ||
      minStock.value === null
    ) {
      return { payload: null, errors: next };
    }

    return {
      payload: {
        sku: sku.value,
        name: name.value,
        cost: cost.value,
        price: price.value,
        stock: stock.value,
        minStock: minStock.value,
      },
      errors: {},
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const result = validate();
    setErrors(result.errors);
    if (!result.payload) return;

    setSaving(true);
    try {
      if (editing) {
        await api.products.update(editing.id, result.payload);
        notify('success', 'Producto actualizado.');
      } else {
        await api.products.create(result.payload);
        notify('success', 'Producto creado.');
      }
      closeForm();
      setReloadKey((key) => key + 1);
    } catch (err) {
      setErrors({ sku: err instanceof ApiError ? err.message : 'No se pudo guardar el producto' });
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeactivate(): Promise<void> {
    if (!deleting) return;
    setDeletingBusy(true);
    try {
      await api.products.deactivate(deleting.id);
      notify('success', 'Producto desactivado.');
      setDeleting(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'No se pudo desactivar');
    } finally {
      setDeletingBusy(false);
    }
  }

  async function confirmReactivate(): Promise<void> {
    if (!reactivating) return;
    setReactivatingBusy(true);
    try {
      await api.products.update(reactivating.id, { isActive: true });
      notify('success', 'Producto reactivado.');
      setReactivating(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'No se pudo reactivar');
    } finally {
      setReactivatingBusy(false);
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Catálogo"
        title="Productos"
        description={`${formatNumber(total)} producto${total === 1 ? '' : 's'} registrado${total === 1 ? '' : 's'}.`}
        actions={canManage ? <Button onClick={openCreate}>Nuevo producto</Button> : undefined}
      />

      <FilterBar>
        <SearchField
          id="products-search"
          label="Buscar producto"
          value={search}
          onChange={setSearch}
          placeholder="Buscar por nombre o SKU…"
        />
        <label className="checkbox">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(event) => {
              setLowStockOnly(event.target.checked);
              setPage(1);
            }}
          />
          Solo stock bajo
        </label>
        <label className="checkbox">
          <span className="sr-only">Estado</span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as 'all' | 'active' | 'inactive');
              setPage(1);
            }}
          >
            <option value="all">Todos</option>
            <option value="active">Activos</option>
            <option value="inactive">Inactivos</option>
          </select>
        </label>
      </FilterBar>

      {error && <Alert tone="error">{error}</Alert>}

      {loading ? (
        <p className="muted"><span className="spinner" aria-hidden="true" /> Cargando productos…</p>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          empty={
            <div className="empty">
              <p className="empty-title">Sin productos</p>
              <p className="empty-text">
                {canManage ? 'Crea tu primer producto para empezar.' : 'Aún no hay productos registrados.'}
              </p>
            </div>
          }
          actions={canManage ? (row) => (
            <>
              <button type="button" className="link-btn" onClick={() => openEdit(row)}>Editar</button>
              {row.isActive ? (
                <button type="button" className="link-btn danger" onClick={() => setDeleting(row)}>
                  Desactivar
                </button>
              ) : (
                <button type="button" className="link-btn" onClick={() => setReactivating(row)}>
                  Reactivar
                </button>
              )}
            </>
          ) : undefined}
        />
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} label="Paginación de productos" />

      {(creating || editing) && (
        <Dialog
          title={editing ? 'Editar producto' : 'Nuevo producto'}
          onClose={closeForm}
          footer={
            <>
              <Button variant="ghost" onClick={closeForm}>Cancelar</Button>
              <Button type="submit" form="product-form" loading={saving}>Guardar</Button>
            </>
          }
        >
          <form id="product-form" className="form-grid" onSubmit={(event) => void submit(event)} noValidate>
            <TextField
              id="product-sku"
              label="SKU"
              value={form.sku}
              onChange={(value) => setForm({ ...form, sku: value })}
              error={errors.sku}
              hint="3 a 25 caracteres. Letras, números y guiones."
              maxLength={25}
              mask={(value) => maskSku(value, 25)}
              required
            />
            <TextField
              id="product-name"
              label="Nombre"
              value={form.name}
              onChange={(value) => setForm({ ...form, name: value })}
              error={errors.name}
              hint="3 a 50 caracteres. Se eliminan espacios extra."
              maxLength={50}
              mask={(value) => maskProductName(value, 50)}
              required
            />
            <NumberField
              id="product-cost"
              label="Costo"
              value={form.cost}
              onChange={(value) => setForm({ ...form, cost: value })}
              step={0.01}
              error={errors.cost}
              required
            />
            <NumberField
              id="product-price"
              label="Precio"
              value={form.price}
              onChange={(value) => setForm({ ...form, price: value })}
              step={0.01}
              error={errors.price}
              required
            />
            <NumberField
              id="product-stock"
              label="Stock"
              value={form.stock}
              onChange={(value) => setForm({ ...form, stock: value })}
              step={1}
              maxDigits={8}
              hint="Hasta 99.000.000."
              error={errors.stock}
              required
            />
            <NumberField
              id="product-min-stock"
              label="Stock mínimo"
              value={form.minStock}
              onChange={(value) => setForm({ ...form, minStock: value })}
              step={1}
              maxDigits={8}
              hint="Hasta 99.000.000."
              error={errors.minStock}
              required
            />
          </form>
        </Dialog>
      )}

      {deleting && (
        <ConfirmDialog
          title="Desactivar producto"
          message={
            <p>
              ¿Desactivar <strong>{deleting.name}</strong>? Dejará de estar disponible para nuevas
              ventas, pero su historial se conserva.
            </p>
          }
          confirmLabel="Desactivar"
          loading={deletingBusy}
          onConfirm={() => void confirmDeactivate()}
          onClose={() => setDeleting(null)}
        />
      )}

      {reactivating && (
        <ConfirmDialog
          title="Reactivar producto"
          message={
            <p>
              ¿Reactivar <strong>{reactivating.name}</strong>? Volverá a estar disponible para
              nuevas ventas.
            </p>
          }
          confirmLabel="Reactivar"
          confirmVariant="primary"
          loading={reactivatingBusy}
          onConfirm={() => void confirmReactivate()}
          onClose={() => setReactivating(null)}
        />
      )}
    </div>
  );
}
