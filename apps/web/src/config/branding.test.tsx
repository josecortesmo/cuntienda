import { cleanup, render, screen } from '@testing-library/react';
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

async function loadBrand(enabled: string) {
  vi.stubEnv('VITE_OPTIONAL_BRAND', enabled);
  vi.resetModules();

  const { branding } = await import('./branding');
  const { BrandMark } = await import('../shared/ui');

  return { branding, BrandMark };
}

describe('Identidad visual de CUNTienda', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('TC-MAR-01 conserva la identidad general', async () => {
    const { branding, BrandMark } = await loadBrand('false');

    render(<BrandMark />);

    expect(branding.optionalBrand.enabled).toBe(false);

    expect(
      screen.getByRole('img', { name: 'CUNTienda' }),
    ).toBeInTheDocument();

    expect(
      screen.queryByText('La Granja'),
    ).not.toBeInTheDocument();
  });

  it('TC-MAR-02 presenta la marca complementaria habilitada', async () => {
    const { branding, BrandMark } = await loadBrand('true');

    render(<BrandMark />);

    expect(branding.optionalBrand.enabled).toBe(true);

    expect(
      screen.getByRole('img', { name: 'CUNTienda' }),
    ).toBeInTheDocument();

    expect(
      screen.getByText('La Granja'),
    ).toBeInTheDocument();
  });

  it('TC-MAR-03 conserva la variante compacta', async () => {
    const { BrandMark } = await loadBrand('true');

    render(<BrandMark compact />);

    expect(
      screen.getByRole('img', { name: 'CUNTienda' }),
    ).toBeInTheDocument();

    expect(
      screen.queryByText('La Granja'),
    ).not.toBeInTheDocument();
  });

  it('TC-MAR-04 no activa la marca con valores invalidos', async () => {
    const { branding, BrandMark } = await loadBrand('invalid');

    render(<BrandMark />);

    expect(branding.optionalBrand.enabled).toBe(false);

    expect(
      screen.queryByText('La Granja'),
    ).not.toBeInTheDocument();
  });
});
