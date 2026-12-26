import { useEffect, useState } from 'react';
import { ApiError } from '../../../shared/api/http';
import { usersApi } from '../../users/api';
import { salesApi } from '../api';
import type {
  Indicators,
  PaymentMethod,
  PaymentTotal,
  SaleItem,
  SaleListItem,
  UserItem,
} from '../../../shared/types';

export function useSalesHistory({
  active,
  isAdmin,
  page,
  search,
  paymentFilter,
  sellerFilter,
  fromDate,
  toDate,
  reloadKey,
}: {
  active: boolean;
  isAdmin: boolean;
  page: number;
  search: string;
  paymentFilter: 'all' | PaymentMethod;
  sellerFilter: string;
  fromDate: string;
  toDate: string;
  reloadKey: number;
}): {
  sales: SaleListItem[];
  saleItems: Record<string, SaleItem[]>;
  total: number;
  amount: string;
  paymentTotals: PaymentTotal[];
  allPayments: { count: number; amount: string };
  pages: number;
  indicators: Indicators | null;
  loading: boolean;
  error: string | null;
  sellers: UserItem[];
} {
  const [sales, setSales] = useState<SaleListItem[]>([]);
  const [saleItems, setSaleItems] = useState<Record<string, SaleItem[]>>({});
  const [total, setTotal] = useState(0);
  const [amount, setAmount] = useState('0.00');
  const [paymentTotals, setPaymentTotals] = useState<PaymentTotal[]>([]);
  const [allPayments, setAllPayments] = useState<{ count: number; amount: string }>({
    count: 0,
    amount: '0.00',
  });
  const [pages, setPages] = useState(1);
  const [indicators, setIndicators] = useState<Indicators | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sellers, setSellers] = useState<UserItem[]>([]);

  useEffect(() => {
    if (!active || !isAdmin) return;
    let current = true;

    void usersApi
      .list({ limit: 100 })
      .then((result) => {
        if (current) setSellers(result.data);
      })
      .catch(() => {
        if (current) setSellers([]);
      });

    return () => {
      current = false;
    };
  }, [active, isAdmin]);

  useEffect(() => {
    if (!active || !isAdmin) return;
    let current = true;

    async function load(): Promise<void> {
      setLoading(true);
      setError(null);
      try {
        const from = fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined;
        const to = toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : undefined;
        const [list, stats] = await Promise.all([
          salesApi.list({
            page,
            limit: 10,
            search: search || undefined,
            paymentMethod: paymentFilter === 'all' ? undefined : paymentFilter,
            userId: sellerFilter === 'all' ? undefined : sellerFilter,
            from,
            to,
          }),
          salesApi.indicators({ groupBy: 'day', topLimit: 5 }),
        ]);
        const entries = await Promise.all(
          list.data.map(async (sale): Promise<[string, SaleItem[]]> => {
            try {
              const full = await salesApi.findOne(sale.id);
              return [sale.id, full.items];
            } catch {
              return [sale.id, []];
            }
          }),
        );
        if (!current) return;
        setSaleItems(Object.fromEntries(entries));
        setSales(list.data);
        setTotal(list.totals.count);
        setAmount(list.totals.amount);
        setPaymentTotals(list.totals.byPaymentMethod);
        setAllPayments(list.totals.allPayments);
        setPages(list.meta.totalPages || 1);
        setIndicators(stats);
      } catch (cause) {
        if (current) setError(cause instanceof ApiError ? cause.message : 'No se pudo cargar el historial');
      } finally {
        if (current) setLoading(false);
      }
    }

    void load();
    return () => {
      current = false;
    };
  }, [active, isAdmin, page, search, paymentFilter, sellerFilter, fromDate, toDate, reloadKey]);

  return { sales, saleItems, total, amount, paymentTotals, allPayments, pages, indicators, loading, error, sellers };
}
