import { expect, test, type Page } from '@playwright/test';

const EMAIL = process.env.E2E_EMAIL ?? 'admin@cuntienda.local';
const PASSWORD = process.env.E2E_PASSWORD ?? 'Admin1234';

async function login(page: Page): Promise<void> {
  await page.goto('/');
  await page.fill('#login-email', EMAIL);
  await page.fill('#login-password', PASSWORD);
  await page.click('form button[type=submit]');
  await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible();
}

test.describe('Autenticación y sesión', () => {
  test('login con credenciales válidas', async ({ page }) => {
    await login(page);
    await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible();
    await expect(page.getByText('API y BD conectadas')).toHaveCount(0);
  });

  test('la sesión persiste al recargar', async ({ page }) => {
    await login(page);
    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Navegación principal' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toHaveCount(0);
  });

  test('cerrar sesión vuelve al login', async ({ page }) => {
    await login(page);
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  });

  test('un token inválido se limpia al cargar y vuelve al login', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('cuntienda.session.token', 'token-invalido');
      localStorage.setItem('cuntienda.session.lastActivity', String(Date.now()));
    });
    await page.reload();

    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('cuntienda.session.token'))).toBeNull();
  });
});

test.describe('Productos (Elizabeth)', () => {
  test('lista productos existentes', async ({ page }) => {
    await login(page);
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('button', { name: 'Productos', exact: true })
      .click();
    await expect(page.getByRole('heading', { name: 'Productos', level: 1 })).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByText('Nike Air Max 90 Negro')).toBeVisible();
  });

  test('abre el alta y valida campos obligatorios', async ({ page }) => {
    await login(page);
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('button', { name: 'Productos', exact: true })
      .click();
    await page.getByRole('button', { name: 'Nuevo producto' }).click();
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('El SKU es obligatorio.')).toBeVisible();
  });

  test('sin overflow horizontal en móvil', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });
});

test.describe('Ventas (Steven, provisional)', () => {
  test('avisa al registrar sin productos y no abre confirmación', async ({ page }) => {
    await login(page);
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('button', { name: 'Ventas', exact: true })
      .click();

    await expect(page.getByText('Agrega al menos un producto a la venta.')).toHaveCount(0);
    await page.getByRole('button', { name: 'Registrar venta' }).click();
    await expect(page.getByText('Agrega al menos un producto a la venta.')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('pide confirmación antes de registrar y permite cancelar', async ({ page }) => {
    await login(page);
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('button', { name: 'Ventas', exact: true })
      .click();

    await page.locator('button:has-text("Agregar"):not([disabled])').first().click();
    await page.getByRole('button', { name: 'Registrar venta' }).click();

    const dialog = page.getByRole('dialog', { name: 'Confirmar venta' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('¿Seguro que deseas registrar esta venta?')).toBeVisible();
    await expect(dialog.getByText('Método de pago: Efectivo')).toBeVisible();

    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('filtra el historial por pago y búsqueda', async ({ page }) => {
    await login(page);
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('button', { name: 'Ventas', exact: true })
      .click();
    await page.getByRole('tab', { name: 'Historial' }).click();

    await expect(page.getByRole('heading', { name: 'Últimas ventas' })).toBeVisible();

    await page.getByLabel('Filtrar por método de pago').selectOption('CASH');
    await page.fill('#sales-history-search', 'zzzz-no-existe');
    await expect(page.getByText('No hay ventas para los filtros aplicados.')).toBeVisible();

    await page.getByRole('button', { name: 'Limpiar' }).click();
    await expect(page.getByText('No hay ventas para los filtros aplicados.')).toHaveCount(0);
  });
});

test.describe('Catálogo vivo (desarrollo)', () => {
  test('está disponible y muestra variantes', async ({ page }) => {
    await login(page);
    await page.getByRole('button', { name: 'Catálogo UI', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Catálogo de componentes', level: 1 })).toBeVisible();
    await expect(page.getByText('Botones')).toBeVisible();
  });
});

test.describe('Usuarios (Elizabeth)', () => {
  test('lista usuarios y muestra el rol', async ({ page }) => {
    await login(page);
    await page
      .getByRole('navigation', { name: 'Navegación principal' })
      .getByRole('button', { name: 'Usuarios', exact: true })
      .click();
    await expect(page.getByRole('heading', { name: 'Usuarios', level: 1 })).toBeVisible();
    await expect(page.getByRole('main').getByText(EMAIL)).toBeVisible();
    await expect(page.getByText('Administrador').first()).toBeVisible();
  });
});
