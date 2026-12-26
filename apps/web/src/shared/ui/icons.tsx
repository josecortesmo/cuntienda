import type { ReactElement } from 'react';
import {
  ArrowLeftRight,
  CircleUserRound,
  Eye,
  EyeOff,
  LayoutDashboard,
  Menu,
  Minus,
  Package,
  Plus,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';

/* Icon pack: Lucide (https://lucide.dev, ISC). Single 24px grid, stroke-based. */
export type IconName =
  | 'dashboard'
  | 'products'
  | 'sales'
  | 'users'
  | 'catalog'
  | 'profile'
  | 'menu'
  | 'close'
  | 'add'
  | 'remove'
  | 'eye'
  | 'eyeOff';

const ICONS: Record<IconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  products: Package,
  sales: ArrowLeftRight,
  users: Users,
  catalog: Sparkles,
  profile: CircleUserRound,
  menu: Menu,
  close: X,
  add: Plus,
  remove: Minus,
  eye: Eye,
  eyeOff: EyeOff,
};

export function Icon({
  name,
  size = 18,
  strokeWidth = 1.8,
  className = '',
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}): ReactElement {
  const Glyph = ICONS[name];
  return (
    <Glyph
      className={`icon ${className}`.trim()}
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden="true"
      focusable="false"
    />
  );
}
