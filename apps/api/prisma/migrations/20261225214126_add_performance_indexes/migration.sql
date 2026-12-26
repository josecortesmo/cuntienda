-- CUNTienda - Migracion: indices de rendimiento
-- Objetivo: acelerar listados y busquedas por texto sin modificar datos ni logica de negocio.
-- Alcance: solo DDL (extension pg_trgm + indices). Compatible con PostgreSQL 16.

-- Busqueda por coincidencia parcial (contains / equals insensible)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- products: busqueda por nombre y SKU + listado por estado y fecha + stock bajo
CREATE INDEX "products_name_trgm_idx" ON "products" USING GIN ("name" gin_trgm_ops);
CREATE INDEX "products_sku_trgm_idx" ON "products" USING GIN ("sku" gin_trgm_ops);
CREATE INDEX "products_is_active_created_at_idx" ON "products" ("is_active", "created_at" DESC);
CREATE INDEX "products_low_stock_idx" ON "products" ("stock") WHERE "is_active" = true;

-- users: login (email sin distinguir mayusculas y busqueda por texto) + listado
CREATE INDEX "users_email_lower_idx" ON "users" (lower("email"));
CREATE INDEX "users_email_trgm_idx" ON "users" USING GIN ("email" gin_trgm_ops);
CREATE INDEX "users_full_name_trgm_idx" ON "users" USING GIN ("full_name" gin_trgm_ops);
CREATE INDEX "users_role_is_active_idx" ON "users" ("role", "is_active");
CREATE INDEX "users_created_at_idx" ON "users" ("created_at" DESC);

-- sale_items: busquedas por nombre y SKU del producto desde ventas
CREATE INDEX "sale_items_product_name_trgm_idx" ON "sale_items" USING GIN ("product_name" gin_trgm_ops);
CREATE INDEX "sale_items_product_sku_trgm_idx" ON "sale_items" USING GIN ("product_sku" gin_trgm_ops);

-- sales: filtro agrupado por metodo de pago dentro de un rango de fechas
CREATE INDEX "sales_payment_method_created_at_idx" ON "sales" ("payment_method", "created_at");

-- refunds: filtro agrupado por metodo de pago dentro de un rango de fechas
CREATE INDEX "refunds_payment_method_created_at_idx" ON "refunds" ("payment_method", "created_at");

-- refund_items: busqueda por nombre (consistente con sale_items)
CREATE INDEX "refund_items_product_name_trgm_idx" ON "refund_items" USING GIN ("product_name" gin_trgm_ops);
