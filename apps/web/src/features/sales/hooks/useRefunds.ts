import { useEffect, useState } from 'react';
import { ApiError } from '../../../shared/api/http';
import { refundsApi } from '../api';
import type { RefundListItem, SaleItem } from '../../../shared/types';

export function useRefunds({
  active,
  isAdmin,
  page,
  reloadKey,
}: {
  active: boolean;
  isAdmin: boolean;
  page: number;
  reloadKey: number;
}): {
  refunds: RefundListItem[];
  refundItems: Record<string, SaleItem[]>;
  pages: number;
  totals: { count: number; amount: string };
  loading: boolean;
  error: string | null;
} {
  const [refunds, setRefunds] = useState<RefundListItem[]>([]);
  const [refundItems, setRefundItems] = useState<Record<string, SaleItem[]>>({});
  const [pages, setPages] = useState(1);
  const [totals, setTotals] = useState({ count: 0, amount: '0.00' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!active || !isAdmin) return;
    let current = true;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const result = await refundsApi.list({ page, limit: 10 });
        const entries = await Promise.all(
          result.data.map(async (refund): Promise<[string, SaleItem[]]> => {
            try {
              const full = await refundsApi.findOne(refund.id);
              return [refund.id, full.items];
            } catch {
              return [refund.id, []];
            }
          }),
        );
        if (!current) return;
        setRefundItems(Object.fromEntries(entries));
        setRefunds(result.data);
        setPages(result.meta.totalPages || 1);
        setTotals(result.totals);
      } catch (cause) {
        if (current) setError(cause instanceof ApiError ? cause.message : 'No se pudieron cargar las devoluciones');
      } finally {
        if (current) setLoading(false);
      }
    }

    void load();
    return () => {
      current = false;
    };
  }, [active, isAdmin, page, reloadKey]);

  return { refunds, refundItems, pages, totals, loading, error };
}
