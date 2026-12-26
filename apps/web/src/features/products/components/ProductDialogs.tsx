import type { FormEvent, ReactElement } from 'react';
import { Button, ConfirmDialog, Dialog, NumberField, TextField } from '../../../shared/ui';
import { maskProductName, maskSku } from '../../../shared/input';
import type { Product } from '../../../shared/types';
import type { ProductFormErrors, ProductFormState } from '../model/forms';

export function ProductFormDialog({
  creating,
  editing,
  form,
  errors,
  saving,
  onFormChange,
  onClose,
  onSubmit,
}: {
  creating: boolean;
  editing: Product | null;
  form: ProductFormState;
  errors: ProductFormErrors;
  saving: boolean;
  onFormChange: (next: ProductFormState) => void;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}): ReactElement | null {
  if (!creating && !editing) return null;

  return (
    <Dialog
      title={editing ? 'Editar producto' : 'Nuevo producto'}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="product-form" loading={saving}>Guardar</Button>
        </>
      }
    >
      <form id="product-form" className="form-grid" onSubmit={(event) => void onSubmit(event)} noValidate>
        <TextField
          id="product-sku"
          label="SKU"
          value={form.sku}
          onChange={(value) => onFormChange({ ...form, sku: value })}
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
          onChange={(value) => onFormChange({ ...form, name: value })}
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
          onChange={(value) => onFormChange({ ...form, cost: value })}
          step={0.01}
          error={errors.cost}
          required
        />
        <NumberField
          id="product-price"
          label="Precio"
          value={form.price}
          onChange={(value) => onFormChange({ ...form, price: value })}
          step={0.01}
          error={errors.price}
          required
        />
        <NumberField
          id="product-stock"
          label="Stock"
          value={form.stock}
          onChange={(value) => onFormChange({ ...form, stock: value })}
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
          onChange={(value) => onFormChange({ ...form, minStock: value })}
          step={1}
          maxDigits={8}
          hint="Hasta 99.000.000."
          error={errors.minStock}
          required
        />
      </form>
    </Dialog>
  );
}

export function ProductStatusDialogs({
  deleting,
  deletingBusy,
  onConfirmDeactivate,
  onCloseDeactivate,
  reactivating,
  reactivatingBusy,
  onConfirmReactivate,
  onCloseReactivate,
}: {
  deleting: Product | null;
  deletingBusy: boolean;
  onConfirmDeactivate: (target: Product) => void;
  onCloseDeactivate: () => void;
  reactivating: Product | null;
  reactivatingBusy: boolean;
  onConfirmReactivate: (target: Product) => void;
  onCloseReactivate: () => void;
}): ReactElement {
  return (
    <>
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
          onConfirm={() => onConfirmDeactivate(deleting)}
          onClose={onCloseDeactivate}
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
          onConfirm={() => onConfirmReactivate(reactivating)}
          onClose={onCloseReactivate}
        />
      )}
    </>
  );
}
