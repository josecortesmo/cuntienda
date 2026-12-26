import { authApi } from '../features/auth/api';
import { productsApi } from '../features/products/api';
import { usersApi } from '../features/users/api';
import { salesApi, refundsApi } from '../features/sales/api';
import { healthApi } from '../shared/api/healthApi';

export { ApiError } from '../shared/api/http';

/** Facade de compatibilidad para pruebas y composición transversal. */
export const api = {
  auth: authApi,
  health: healthApi,
  products: productsApi,
  users: usersApi,
  sales: salesApi,
  refunds: refundsApi,
};
