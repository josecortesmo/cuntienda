/**
 * Identidad de la aplicación.
 * Marca CUNTienda fija; la marca opcional (La Granja) se define por compilación,
 * sin endpoint ni configuración dinámica.
 */
export const branding = {
  appName: 'CUNTienda',
  wordmark: 'Cuntienda',
  monogram: 'C',
  tagline: 'Gestión clara para tu tienda rápida',
  description:
    'Productos, inventario, ventas y usuarios en una sola interfaz. Rápida en mostrador, clara para decidir.',
  themeColor: '#070503',
  optionalBrand: {
    enabled: import.meta.env.VITE_OPTIONAL_BRAND === 'true',
    name: 'La Granja',
  },
} as const;

export type Branding = typeof branding;
