import type { ReactElement } from 'react';
import { formatMoney } from '../../../shared/utils';
import type { Indicators } from '../../../shared/types';

/* ---------- Top products list (shared by History and Dashboard) ---------- */

export function TopProductsList({
  items,
  className = 'list',
}: {
  items: Indicators['topProducts'];
  className?: string;
}): ReactElement {
  return (
    <ul className={className}>
      {items.map((item, index) => (
        <li className="list-row" key={item.productId}>
          <div className="row-inline">
            <span className="rank">{index + 1}</span>
            <div>
              <p className="list-title">{item.name}</p>
              <p className="muted small">{item.quantity} unidades</p>
            </div>
          </div>
          <strong>{formatMoney(item.amount)}</strong>
        </li>
      ))}
    </ul>
  );
}
