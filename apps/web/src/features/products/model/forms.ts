export type ProductFormState = {
  sku: string;
  name: string;
  cost: string;
  price: string;
  stock: string;
  minStock: string;
};

export type ProductFormErrors = Partial<Record<keyof ProductFormState, string>>;

export const EMPTY_PRODUCT_FORM: ProductFormState = {
  sku: '',
  name: '',
  cost: '',
  price: '',
  stock: '',
  minStock: '',
};
