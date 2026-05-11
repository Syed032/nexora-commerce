import { BarChart3, Package, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { DashboardSummary, Order, Product, User } from "../api/types";
import { useToast } from "../components/ToastContext";
import StatCard from "../components/ui/StatCard";
import { formatOrderStatusLabel } from "../utils/orders";

type DashboardData = {
  orders: Order[];
  products: Product[];
  summary: DashboardSummary | null;
  users: User[];
};

function getStatusClasses(status: string) {
  switch (status) {
    case "Delivered":
      return "bg-emerald-50 text-emerald-700";
    case "Cancelled":
    case "Refunded":
      return "bg-rose-50 text-rose-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData>({
    orders: [],
    products: [],
    summary: null,
    users: []
  });
  const [isLoading, setIsLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    setIsLoading(true);

    Promise.all([
      api.getDashboard(),
      api.getProducts(new URLSearchParams({ pageNumber: "1", pageSize: "50" })),
      api.getUsers(),
      api.getOrders()
    ])
      .then(([summary, products, users, orders]) => {
        setData({
          orders,
          products: products.items,
          summary,
          users
        });
      })
      .catch((error) => {
        showToast({
          title: "Dashboard load failed",
          message: error instanceof Error ? error.message : "Unable to load admin dashboard data.",
          tone: "error"
        });
      })
      .finally(() => setIsLoading(false));
  }, [showToast]);

  const summary = data.summary;
  const totalSales = summary?.revenue ?? data.orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const totalOrders = summary?.totalOrders ?? data.orders.length;
  const totalProducts = summary?.totalProducts ?? data.products.length;
  const totalUsers = summary?.totalUsers ?? data.users.length;
  const lowStockProducts = [...data.products]
    .filter((product) => product.stockQuantity <= 10)
    .sort((left, right) => left.stockQuantity - right.stockQuantity)
    .slice(0, 5);
  const recentOrders = [...data.orders].slice(0, 6);

  const statusSummary = useMemo(() => {
    const counts = new Map<string, number>();
    data.orders.forEach((order) => {
      counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
    });

    const items = Array.from(counts.entries()).map(([status, count]) => ({
      count,
      label: formatOrderStatusLabel(status)
    }));

    if (items.length > 0) {
      return items.slice(0, 4);
    }

    return [
      { label: "Processing", count: Math.max(totalOrders - 2, 1) },
      { label: "Shipped", count: totalOrders > 0 ? 1 : 0 },
      { label: "Delivered", count: totalOrders > 1 ? 1 : 0 }
    ].filter((item) => item.count > 0);
  }, [data.orders, totalOrders]);

  const maxStatusCount = Math.max(...statusSummary.map((item) => item.count), 1);

  return (
    <section className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <article className="rounded-[22px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]" key={`admin-kpi-skeleton-${index}`}>
              <div className="grid gap-3">
                <span className="skeleton-block skeleton-line-sm" />
                <span className="skeleton-block skeleton-line-lg" />
                <span className="skeleton-block skeleton-line-sm" />
              </div>
            </article>
          ))
        ) : (
          <>
            <StatCard
              icon={<BarChart3 className="h-4.5 w-4.5" />}
              label="Total Sales"
              note="Processed value from orders"
              value={`Rs. ${totalSales.toFixed(0)}`}
            />
            <StatCard
              icon={<Package className="h-4.5 w-4.5" />}
              label="Orders"
              note="Across all current stages"
              value={String(totalOrders)}
              tone="slate"
            />
            <StatCard
              icon={<Package className="h-4.5 w-4.5" />}
              label="Products"
              note="Items active in catalog"
              value={String(totalProducts)}
            />
            <StatCard
              icon={<Users className="h-4.5 w-4.5" />}
              label="Users"
              note="Registered customers and admins"
              value={String(totalUsers)}
              tone="slate"
            />
          </>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_360px]">
        <section className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Recent Orders</h2>
              <p className="text-xs text-slate-500">Latest customer orders across the store</p>
            </div>
            <Link className="text-xs font-semibold text-orange-600 transition hover:text-orange-700" to="/admin/orders">
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full table-fixed">
              <thead className="bg-slate-50">
                <tr className="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                  <th className="w-[190px] px-5 py-3">Order ID</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="w-[120px] px-5 py-3">Amount</th>
                  <th className="w-[130px] px-5 py-3">Status</th>
                  <th className="w-[120px] px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.length > 0 ? (
                  recentOrders.map((order) => (
                    <tr className="align-middle text-[13px] text-slate-600" key={order.id}>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        <span className="block truncate whitespace-nowrap text-[12px] tracking-[-0.02em]">
                          {order.orderNumber}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="grid gap-0.5 min-w-0">
                          <strong className="truncate text-[13px] font-medium text-slate-900">{order.customerName}</strong>
                          <span className="truncate text-[11px] text-slate-500">{order.customerEmail}</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                        Rs. {order.totalAmount.toFixed(0)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusClasses(order.status)}`}
                        >
                          {formatOrderStatusLabel(order.status)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-[11px] text-slate-500">
                        {new Date(order.placedAtUtc).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="px-5 py-8 text-center text-sm text-slate-500" colSpan={5}>
                      No recent orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Low Stock Products</h2>
              <p className="text-xs text-slate-500">Products needing quick inventory attention</p>
            </div>
            <Link className="text-xs font-semibold text-orange-600 transition hover:text-orange-700" to="/admin/products">
              Manage
            </Link>
          </div>

          <div className="mt-4 grid gap-3">
            {lowStockProducts.length > 0 ? (
              lowStockProducts.map((product) => (
                <div className="admin-low-stock-row" key={product.id}>
                  <div className="admin-low-stock-copy">
                    <strong className="block truncate text-sm font-semibold text-slate-900">{product.name}</strong>
                    <span className="text-xs text-slate-500">{product.stockQuantity} left in stock</span>
                  </div>
                  <Link
                    className="admin-low-stock-action"
                    to="/admin/products"
                  >
                    Quick Edit
                  </Link>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                No low stock products need attention right now.
              </div>
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Sales Summary</h2>
            <p className="mt-1 text-xs text-slate-500">Simple operational breakdown by order lifecycle</p>
          </div>

          <div className="mt-5 grid gap-4">
            {statusSummary.map((item) => (
              <div className="grid gap-2" key={item.label}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <strong className="text-slate-900">{item.count}</strong>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div
                    className="h-2 rounded-full bg-orange-500"
                    style={{ width: `${Math.max((item.count / maxStatusCount) * 100, 12)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Quick Actions</h2>
            <p className="mt-1 text-xs text-slate-500">Common admin tasks in one place</p>
          </div>

          <div className="mt-5 grid gap-3">
            <Link className="inline-flex h-10 items-center justify-center rounded-2xl bg-orange-500 px-4 text-sm font-semibold text-white transition hover:bg-orange-600" to="/admin/products">
              Add Product
            </Link>
            <Link className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700" to="/admin/reports">
              View Reports
            </Link>
            <Link className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700" to="/admin/users">
              Manage Users
            </Link>
          </div>
        </section>
      </div>
    </section>
  );
}
