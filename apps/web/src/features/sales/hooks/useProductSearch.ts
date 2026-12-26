import { useEffect, useState } from 'react';
import { productsApi } from '../../products/api';
import type { Product } from '../../../shared/types';

export function useProductSearch(search: string, active: boolean): {
  results: Product[];
  searching: boolean;
} {
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!active) return;
    let current = true;
    const timer = window.setTimeout(() => {
      setSearching(true);
      void productsApi
        .list({ search: search.trim() || undefined, isActive: true, limit: 12, sortBy: 'name', sortOrder: 'asc' })
        .then((result) => {
          if (current) setResults(result.data);
        })
        .catch(() => {
          if (current) setResults([]);
        })
        .finally(() => {
          if (current) setSearching(false);
        });
    }, 350);

    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [search, active]);

  return { results, searching: active && searching };
}
