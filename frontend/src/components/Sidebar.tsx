import {
  Heart,
  LogOut,
  Settings,
  ShoppingBag,
  ShoppingCart,
  UserCircle2,
  X,
  ReceiptText,
  type LucideIcon
} from "lucide-react";
import { NavLink } from "react-router-dom";

type SidebarProps = {
  cartItems: number;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  userName: string;
};

type MenuItem = {
  badge?: boolean;
  icon: LucideIcon;
  label: string;
  to: string;
};

const menuItems: MenuItem[] = [
  { label: "Shop", to: "/shop", icon: ShoppingBag },
  { label: "Wishlist", to: "/wishlist", icon: Heart },
  { label: "Orders", to: "/orders", icon: ReceiptText },
  { label: "Cart", to: "/cart", icon: ShoppingCart, badge: true },
  { label: "Profile", to: "/profile", icon: UserCircle2 },
  { label: "Settings", to: "/settings", icon: Settings }
];

export default function Sidebar({
  cartItems,
  isOpen,
  onClose,
  onLogout,
  userName
}: SidebarProps) {
  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-slate-950/30 transition md:hidden ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[220px] flex-col overflow-hidden border-r border-slate-200 bg-white px-3 py-4 transition md:sticky md:top-3 md:z-20 md:h-[calc(100dvh-1.5rem)] md:translate-x-0 md:rounded-[24px] md:border md:shadow-[0_14px_34px_rgba(15,23,42,0.06)] ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-2xl bg-[linear-gradient(135deg,#f97316,#fb923c)] text-white shadow-[0_10px_20px_rgba(249,115,22,0.18)]">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-[-0.03em] text-slate-900">Secure Ordering</p>
              <p className="text-[11px] text-slate-500">Marketplace</p>
            </div>
          </div>

          <button
            className="grid h-8 w-8 place-items-center rounded-xl border border-slate-200 text-slate-500 md:hidden"
            onClick={onClose}
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 shrink-0 rounded-2xl bg-slate-50 px-3 py-2.5">
          <p className="truncate text-sm font-semibold text-slate-900">{userName}</p>
          <p className="mt-0.5 text-xs text-slate-500">Customer dashboard</p>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="grid gap-1">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-2xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-orange-50 text-orange-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`
                }
                key={item.label}
                onClick={onClose}
                end
                to={item.to}
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <span
                        className={`grid h-8 w-8 place-items-center rounded-xl transition ${
                          isActive
                            ? "bg-white text-orange-600 shadow-sm"
                            : "bg-slate-100 text-slate-500 group-hover:bg-orange-50 group-hover:text-orange-600"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>{item.label}</span>
                    </span>

                    {item.badge ? (
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-orange-700 shadow-sm">
                        {cartItems}
                      </span>
                    ) : null}
                  </>
                )}
              </NavLink>
            );
          })}
          </div>
        </nav>

        <div className="shrink-0 pt-4">
          <button
            className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
            onClick={onLogout}
            type="button"
          >
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-slate-100 text-slate-500">
              <LogOut className="h-4 w-4" />
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
