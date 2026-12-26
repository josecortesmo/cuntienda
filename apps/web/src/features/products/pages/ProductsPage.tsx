import { useEffect, useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { ApiError } from '../../../shared/api/http';
import { productsApi } from '../api';
import { Alert, Button, DataTable, FilterBar, PageHeader, Pagination, SearchField, StatusBadge, useToast, type DataColumn } from '../../../shared/ui';
import { canManageProducts, formatMoney, formatNumber } from '../../../shared/utils';
import {
  LIMITS,
  validateAmountField,
  validateIntegerField,
  validateProductName,
  validateSku,
} from '../../../shared/validation';
import { ProductFormDialog, ProductStatusDialogs } from '../components/ProductDialogs';
import { EMPTY_PRODUCT_FORM, type ProductFormErrors, type ProductFormState } from '../model/forms';
import type { AuthUser, Product } from '../../../shared/types';
import type { ProductPayload } from '../api';

/**
 * Productos e inventario — dueño: Elizabeth.
 * Contrato: GET/POST /products, GET/PATCH/DELETE /products/:id, GET /products/low-stock.
 */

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
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [errors, setErrors] = useState<ProductFormErrors>({});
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
        const result = await productsApi.list({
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
    setForm(EMPTY_PRODUCT_FORM);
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

  function validate(): { payload: ProductPayload | null; errors: ProductFormErrors } {
    const next: ProductFormErrors = {};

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
        await productsApi.update(editing.id, result.payload);
        notify('success', 'Producto actualizado.');
      } else {
        await productsApi.create(result.payload);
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
      await productsApi.deactivate(deleting.id);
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
      await productsApi.update(reactivating.id, { isActive: true });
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

      <ProductFormDialog
        creating={creating}
        editing={editing}
        form={form}
        errors={errors}
        saving={saving}
        onFormChange={setForm}
        onClose={closeForm}
        onSubmit={submit}
      />

      <ProductStatusDialogs
        deleting={deleting}
        deletingBusy={deletingBusy}
        onConfirmDeactivate={() => { void confirmDeactivate(); }}
        onCloseDeactivate={() => setDeleting(null)}
        reactivating={reactivating}
        reactivatingBusy={reactivatingBusy}
        onConfirmReactivate={() => { void confirmReactivate(); }}
        onCloseReactivate={() => setReactivating(null)}
      />
    </div>
  );
}
