import { BarChart3, Download, Package, ReceiptText, Users, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { DashboardSummary, Order, Product, User } from "../api/types";
import { useToast } from "../components/ToastContext";

type ReportType = "sales" | "catalog" | "users";

type ReportPayload = {
  dashboard: DashboardSummary;
  orders: Order[];
  products: Product[];
  users: User[];
};

type ActiveReport =
  | {
      payload: ReportPayload;
      type: ReportType;
    }
  | null;

const reportItems = [
  { label: "Sales Report", note: "Revenue and order movement snapshot", icon: BarChart3, action: "sales" as const },
  { label: "Order Export", note: "Download current order data", icon: ReceiptText, action: "export" as const },
  { label: "Catalog Report", note: "Inventory and product availability", icon: Package, action: "catalog" as const },
  { label: "User Report", note: "Customer and admin access summary", icon: Users, action: "users" as const }
];

export default function AdminReportsPage() {
  const [activeReport, setActiveReport] = useState<ActiveReport>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const { showToast } = useToast();

  const fetchReportPayload = async (): Promise<ReportPayload> => {
    const [dashboard, orders, products, users] = await Promise.all([
      api.getDashboard(),
      api.getOrders(),
      api.getProducts(new URLSearchParams({ pageNumber: "1", pageSize: "150" })),
      api.getUsers()
    ]);

    return {
      dashboard,
      orders,
      products: products.items,
      users
    };
  };

  const handleOpenReport = async (type: ReportType) => {
    setLoadingAction(type);

    try {
      const payload = await fetchReportPayload();
      setActiveReport({ type, payload });
    } catch (error) {
      showToast({
        title: "Unable to open report",
        message: error instanceof Error ? error.message : "Report generation failed.",
        tone: "error"
      });
    } finally {
      setLoadingAction(null);
    }
  };

  const handleExportOrders = async () => {
    setLoadingAction("export");

    try {
      const file = await api.exportOrdersCsv();
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "orders-export.csv";
      anchor.click();
      URL.revokeObjectURL(url);
      showToast({
        title: "Export ready",
        message: "Orders CSV download has started.",
        tone: "success"
      });
    } catch (error) {
      showToast({
        title: "Export failed",
        message: error instanceof Error ? error.message : "Unable to export orders.",
        tone: "error"
      });
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <section className="grid gap-4">
      <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
        <h1 className="text-xl font-semibold tracking-[-0.04em] text-slate-900">Reports</h1>
        <p className="mt-1 text-sm text-slate-500">Access clean operational reports and exports for the admin team.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {reportItems.map((item) => {
          const Icon = item.icon;
          const isLoading = loadingAction === item.action;

          return (
            <article
              className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-[0_18px_38px_rgba(249,115,22,0.09)]"
              key={item.label}
            >
              <div className="grid gap-4">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-orange-50 text-orange-600">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">{item.label}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-500">{item.note}</p>
                </div>
                <button
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                  onClick={() =>
                    item.action === "export" ? void handleExportOrders() : void handleOpenReport(item.action)
                  }
                  type="button"
                >
                  {isLoading ? (
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-orange-200 border-t-orange-600" />
                      Loading...
                    </span>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      Open
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Admin Reporting Flow</h2>
            <p className="mt-1 text-sm text-slate-500">Use the dashboard and orders pages for the latest live business data.</p>
          </div>
          <Link className="inline-flex h-9 items-center justify-center rounded-2xl bg-orange-500 px-4 text-sm font-semibold text-white transition hover:bg-orange-600" to="/admin">
            Back to Dashboard
          </Link>
        </div>
      </div>

      {activeReport && <ReportModal activeReport={activeReport} onClose={() => setActiveReport(null)} />}
    </section>
  );
}

function ReportModal({
  activeReport,
  onClose
}: {
  activeReport: Exclude<ActiveReport, null>;
  onClose: () => void;
}) {
  return (
    <div className="dialog-backdrop" role="presentation">
      <div
        aria-labelledby="admin-report-title"
        aria-modal="true"
        className="dialog-card report-dialog-card"
        role="dialog"
      >
        <div className="report-dialog-header">
          <div>
            <p className="eyebrow">Live Report</p>
            <h3 className="text-lg font-semibold text-slate-900" id="admin-report-title">
              {getReportTitle(activeReport.type)}
            </h3>
            <p className="mt-1 text-sm text-slate-500">Generated from current database data in the admin workspace.</p>
          </div>
          <button className="ghost-button !min-h-9 !px-2.5" onClick={onClose} type="button">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="report-dialog-body">
          {activeReport.type === "sales" && <SalesReport payload={activeReport.payload} />}
          {activeReport.type === "catalog" && <CatalogReport payload={activeReport.payload} />}
          {activeReport.type === "users" && <UserReport payload={activeReport.payload} />}
        </div>

        <div className="dialog-actions report-dialog-actions">
          <button className="primary-button" onClick={onClose} type="button">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function SalesReport({ payload }: { payload: ReportPayload }) {
  const totalRevenue = payload.dashboard.revenue;
  const totalOrders = payload.dashboard.totalOrders;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const recentSales = [...payload.orders]
    .sort((left, right) => +new Date(right.placedAtUtc) - +new Date(left.placedAtUtc))
    .slice(0, 5);
  const topProducts = getTopProducts(payload.orders).slice(0, 5);

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-3">
        <MetricCard label="Total Revenue" value={`Rs. ${totalRevenue.toFixed(0)}`} />
        <MetricCard label="Total Orders" value={String(totalOrders)} />
        <MetricCard label="Average Order Value" value={`Rs. ${averageOrderValue.toFixed(0)}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.08fr_0.92fr]">
        <section className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-sm font-semibold text-slate-900">Recent Sales</h4>
          <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="grid grid-cols-[1.2fr_1.1fr_0.8fr_0.8fr] gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
              <span>Order ID</span>
              <span>Customer</span>
              <span>Total</span>
              <span>Date</span>
            </div>
            <div className="grid">
              {recentSales.map((order) => (
                <div className="grid grid-cols-[1.2fr_1.1fr_0.8fr_0.8fr] gap-3 border-t border-slate-100 px-3 py-2.5 text-[13px] text-slate-700 first:border-t-0" key={order.id}>
                  <strong className="truncate text-[12px] font-semibold text-slate-900">{order.orderNumber}</strong>
                  <span className="truncate">{order.customerName}</span>
                  <span className="font-semibold text-orange-600">Rs. {order.totalAmount.toFixed(0)}</span>
                  <span className="text-xs text-slate-500">{new Date(order.placedAtUtc).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-sm font-semibold text-slate-900">Top Products</h4>
          <div className="mt-3 grid gap-2">
            {topProducts.map((product) => (
              <div className="rounded-2xl bg-white px-3 py-2" key={product.name}>
                <div className="flex items-center justify-between gap-3">
                  <strong className="truncate text-sm text-slate-900">{product.name}</strong>
                  <span className="text-sm font-semibold text-orange-600">Rs. {product.revenue.toFixed(0)}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">{product.quantity} units sold</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function CatalogReport({ payload }: { payload: ReportPayload }) {
  const lowStockProducts = [...payload.products]
    .filter((product) => product.stockQuantity <= 10)
    .sort((left, right) => left.stockQuantity - right.stockQuantity)
    .slice(0, 5);

  const categoryCounts = Object.entries(
    payload.products.reduce<Record<string, number>>((accumulator, product) => {
      accumulator[capitalize(product.category)] = (accumulator[capitalize(product.category)] ?? 0) + 1;
      return accumulator;
    }, {})
  ).sort((left, right) => right[1] - left[1]);

  const topRatedProducts = [...payload.products]
    .sort((left, right) => right.rating - left.rating || right.reviewCount - left.reviewCount)
    .slice(0, 5);

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-3">
        <MetricCard label="Total Products" value={String(payload.products.length)} />
        <MetricCard label="Low Stock Items" value={String(payload.dashboard.lowStockProducts)} />
        <MetricCard label="Inventory Categories" value={String(categoryCounts.length)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <section className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <h4 className="text-sm font-semibold text-slate-900">Category Counts</h4>
          <div className="mt-3 grid gap-2">
            {categoryCounts.slice(0, 6).map(([category, count]) => (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3 py-2" key={category}>
                <span className="text-sm font-medium text-slate-900">{category}</span>
                <span className="text-sm font-semibold text-orange-600">{count}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4">
          <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-sm font-semibold text-slate-900">Low Stock Products</h4>
            <div className="mt-3 grid gap-2">
              {lowStockProducts.map((product) => (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3 py-2" key={product.id}>
                  <span className="truncate text-sm font-medium text-slate-900">{product.name}</span>
                  <span className="text-sm font-semibold text-orange-600">{product.stockQuantity} left</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-sm font-semibold text-slate-900">Highest Rated Products</h4>
            <div className="mt-3 grid gap-2">
              {topRatedProducts.map((product) => (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3 py-2" key={product.id}>
                  <span className="truncate text-sm font-medium text-slate-900">{product.name}</span>
                  <span className="text-sm font-semibold text-orange-600">{product.rating.toFixed(1)} / 5</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function UserReport({ payload }: { payload: ReportPayload }) {
  const adminUsers = payload.users.filter((user) => user.role === "Admin");
  const customerUsers = payload.users.filter((user) => user.role === "Customer");
  const recentUsers = [...payload.users]
    .sort((left, right) => +new Date(right.createdAtUtc) - +new Date(left.createdAtUtc))
    .slice(0, 5);
  const recentThreshold = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentJoinCount = payload.users.filter((user) => +new Date(user.createdAtUtc) >= recentThreshold).length;

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-3">
        <MetricCard label="Total Users" value={String(payload.users.length)} />
        <MetricCard label="Admin Count" value={String(adminUsers.length)} />
        <MetricCard label="Customer Count" value={String(customerUsers.length)} />
      </div>

      <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-slate-900">Recent Users</h4>
          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            {recentJoinCount} joined in the last 30 days
          </span>
        </div>
        <div className="mt-3 grid gap-2">
          {recentUsers.map((user) => (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3 py-2" key={user.id}>
              <div>
                <strong className="block text-sm text-slate-900">{user.fullName}</strong>
                <span className="text-xs text-slate-500">{user.email}</span>
              </div>
              <div className="text-right">
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-orange-600">{user.role}</span>
                <span className="text-xs text-slate-500">{new Date(user.createdAtUtc).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-3.5">
      <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</span>
      <strong className="mt-2.5 block text-[1.2rem] font-black tracking-[-0.05em] text-slate-900">{value}</strong>
    </div>
  );
}

function getTopProducts(orders: Order[]) {
  const map = new Map<string, { name: string; quantity: number; revenue: number }>();

  orders.forEach((order) => {
    order.items.forEach((item) => {
      const current = map.get(item.productId) ?? {
        name: item.productName,
        quantity: 0,
        revenue: 0
      };

      current.quantity += item.quantity;
      current.revenue += item.quantity * item.unitPrice;
      map.set(item.productId, current);
    });
  });

  return [...map.values()].sort((left, right) => right.revenue - left.revenue);
}

function getReportTitle(type: ReportType) {
  switch (type) {
    case "sales":
      return "Sales Report";
    case "catalog":
      return "Catalog Report";
    case "users":
      return "User Report";
  }
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
