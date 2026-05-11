import { Package, Search, ShoppingCart, Truck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import type { Order } from "../api/types";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import { useToast } from "../components/ToastContext";
import { useAuth } from "../features/auth/AuthContext";
import { useCart } from "../features/cart/CartContext";
import { formatOrderStatusLabel } from "../utils/orders";

const orderFilters = ["All", "Processing", "Shipped", "Delivered", "Cancelled"] as const;

function mapOrderToFilter(status: string) {
  if (status === "Cancelled") {
    return "Cancelled";
  }

  if (status === "Delivered") {
    return "Delivered";
  }

  if (status === "Shipped") {
    return "Shipped";
  }

  return "Processing";
}

function getStatusClasses(status: string) {
  const normalized = mapOrderToFilter(status);

  switch (normalized) {
    case "Delivered":
      return "bg-emerald-50 text-emerald-700";
    case "Cancelled":
      return "bg-rose-50 text-rose-700";
    case "Shipped":
      return "bg-sky-50 text-sky-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

function getProgressIndex(status: string) {
  switch (status) {
    case "Shipped":
      return 2;
    case "Delivered":
      return 3;
    default:
      return 0;
  }
}

export default function OrdersPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { cart, addToCart } = useCart();
  const { showToast } = useToast();
  const activeOrderId = searchParams.get("order") ?? "";
  const activeView = searchParams.get("view") ?? "details";
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<(typeof orderFilters)[number]>("All");
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setIsLoading(true);
    setError("");

    api.getOrders()
      .then(setOrders)
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load orders."))
      .finally(() => setIsLoading(false));
  }, []);

  const filteredOrders = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesFilter = filter === "All" || mapOrderToFilter(order.status) === filter;
      const searchHaystack = `${order.orderNumber} ${order.items.map((item) => item.productName).join(" ")}`
        .toLowerCase();
      const matchesSearch = !normalizedSearch || searchHaystack.includes(normalizedSearch);

      return matchesFilter && matchesSearch;
    });
  }, [filter, orders, search]);

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const handleBuyAgain = async (order: Order) => {
    if (order.items.length === 0) {
      return;
    }

    setBusyOrderId(order.id);

    try {
      for (const item of order.items) {
        await addToCart(item.productId, item.quantity);
      }

      showToast({
        title: "Added to cart",
        message: `${order.items.length} item(s) from ${order.orderNumber} were added to your cart again.`,
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Unable to buy again",
        message: err instanceof Error ? err.message : "Unable to add items to cart right now.",
        tone: "error"
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCancelOrder = async (order: Order) => {
    setBusyOrderId(order.id);

    try {
      const updated = await api.cancelOrder(order.id);
      setOrders((current) => current.map((item) => (item.id === order.id ? updated : item)));
      showToast({
        title: "Order cancelled",
        message: `${order.orderNumber} was cancelled successfully.`,
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Cancellation failed",
        message: err instanceof Error ? err.message : "Unable to cancel this order.",
        tone: "error"
      });
    } finally {
      setBusyOrderId(null);
    }
  };

  const openOrderPanel = (orderId: string, view: "details" | "tracking") => {
    const next = new URLSearchParams(searchParams);
    next.set("order", orderId);
    next.set("view", view);
    setSearchParams(next, { replace: true });
  };

  const closeOrderPanel = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("order");
    next.delete("view");
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-3 text-slate-900 sm:p-4">
      <div className="mx-auto grid max-w-[1500px] gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
        <Sidebar
          cartItems={cart.totalItems}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onLogout={() => void handleLogout()}
          userName={user?.fullName ?? "Customer"}
        />

        <main className="grid min-w-0 gap-3">
          <Header
            onMenuClick={() => setIsSidebarOpen(true)}
            onSearchChange={setSearch}
            search={search}
            userName={user?.fullName ?? "Customer"}
          />

          <section className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold tracking-[-0.04em] text-slate-900">My Orders</h1>
                <p className="mt-1 text-sm text-slate-500">Track purchases and order history</p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {orderFilters.map((option) => (
                  <button
                    className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      filter === option
                        ? "bg-orange-500 text-white shadow-[0_10px_20px_rgba(249,115,22,0.18)]"
                        : "border border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                    }`}
                    key={option}
                    onClick={() => setFilter(option)}
                    type="button"
                  >
                    {option}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-[300px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className="h-10 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by product or order id"
                  value={search}
                />
              </div>
            </div>
          </section>

          {error ? (
            <section className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </section>
          ) : null}

          {isLoading ? (
            <section className="grid gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  className="h-[230px] animate-pulse rounded-[24px] border border-slate-200 bg-white"
                  key={`order-skeleton-${index}`}
                />
              ))}
            </section>
          ) : filteredOrders.length === 0 ? (
            <section className="grid min-h-[420px] place-items-center rounded-[24px] border border-slate-200 bg-white px-6 py-12 text-center shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
              <div className="grid max-w-[320px] justify-items-center gap-4">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-orange-50 text-orange-600">
                  <Package className="h-6 w-6" />
                </div>
                <div className="grid gap-1.5">
                  <h2 className="text-lg font-semibold tracking-[-0.03em] text-slate-900">No orders yet</h2>
                  <p className="text-sm leading-6 text-slate-500">Start shopping and your orders will appear here.</p>
                </div>
                <Link
                  className="inline-flex h-10 items-center justify-center rounded-2xl bg-orange-500 px-4 text-sm font-semibold text-white transition hover:bg-orange-600"
                  to="/shop"
                >
                  Explore Products
                </Link>
              </div>
            </section>
          ) : (
            <section className="grid gap-3">
              {filteredOrders.map((order) => {
                const firstItem = order.items[0];
                const progressIndex = getProgressIndex(order.status);
                const canCancel = ["Processing", "Shipped"].includes(order.status);
                const showTracker = ["Shipped", "Delivered"].includes(order.status);
                const isExpanded = activeOrderId === order.id;

                return (
                  <article
                    className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] sm:p-5"
                    key={order.id}
                  >
                    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-start">
                      <div className="grid gap-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="grid gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <strong className="text-sm font-semibold text-slate-900">{order.orderNumber}</strong>
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusClasses(order.status)}`}>
                                {formatOrderStatusLabel(order.status)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500">
                              Ordered on {new Date(order.placedAtUtc).toLocaleDateString()}
                            </p>
                          </div>

                          <strong className="text-base font-semibold tracking-[-0.03em] text-slate-900">
                            Rs. {order.totalAmount.toFixed(0)}
                          </strong>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-[108px_minmax(0,1fr)]">
                          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                            <img
                              alt={firstItem?.productName ?? "Ordered product"}
                              className="h-[108px] w-full object-cover"
                              src={firstItem?.productImageUrl}
                            />
                          </div>

                          <div className="grid gap-2">
                            <div className="grid gap-1">
                              <h2 className="text-sm font-semibold leading-5 text-slate-900">
                                {firstItem?.productName ?? "Order items"}
                              </h2>
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                <span>Brand: Secure Ordering</span>
                                <span>Quantity: {firstItem?.quantity ?? 0}</span>
                                <span>Payment: {order.paymentMethod}</span>
                              </div>
                            </div>

                            {order.items.length > 1 ? (
                              <p className="text-xs text-slate-500">
                                + {order.items.length - 1} more item(s) in this order
                              </p>
                            ) : null}

                            {showTracker ? (
                              <div className="mt-1 grid gap-2">
                                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                                  <Truck className="h-3.5 w-3.5 text-orange-500" />
                                  Order Tracking
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                  {["Ordered", "Processing", "Shipped", "Delivered"].map((step, index) => {
                                    const isComplete = index <= progressIndex;

                                    return (
                                      <div className="grid gap-2" key={`${order.id}-${step}`}>
                                        <div className={`h-1.5 rounded-full ${isComplete ? "bg-orange-500" : "bg-slate-200"}`} />
                                        <span className={`text-[11px] font-medium ${isComplete ? "text-slate-900" : "text-slate-400"}`}>
                                          {step}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                        <button
                          className="inline-flex h-9 items-center justify-center rounded-2xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                          onClick={() => openOrderPanel(order.id, "details")}
                          type="button"
                        >
                          View Details
                        </button>
                        <button
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-2xl bg-orange-500 px-3 text-xs font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                          disabled={busyOrderId === order.id || !firstItem}
                          onClick={() => void handleBuyAgain(order)}
                          type="button"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          {busyOrderId === order.id ? "Adding..." : "Buy Again"}
                        </button>
                        {canCancel ? (
                          <button
                            className="inline-flex h-9 items-center justify-center rounded-2xl border border-rose-200 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                            disabled={busyOrderId === order.id}
                            onClick={() => void handleCancelOrder(order)}
                            type="button"
                          >
                            Cancel Order
                          </button>
                        ) : null}
                        <button
                          className="inline-flex h-9 items-center justify-center rounded-2xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                          onClick={() => openOrderPanel(order.id, "tracking")}
                          type="button"
                        >
                          Track Order
                        </button>
                      </div>
                    </div>

                    {isExpanded ? (
                      <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-50 p-4">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900">
                              {activeView === "tracking" ? "Tracking details" : "Order details"}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {activeView === "tracking"
                                ? `Live progress for ${order.orderNumber}`
                                : `Full summary for ${order.orderNumber}`}
                            </p>
                          </div>
                          <button
                            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                            onClick={closeOrderPanel}
                            type="button"
                          >
                            Close
                          </button>
                        </div>

                        {activeView === "tracking" ? (
                          <div className="grid gap-4">
                            <div className="grid gap-3 sm:grid-cols-3">
                              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Current status</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">{formatOrderStatusLabel(order.status)}</p>
                              </div>
                              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Estimated delivery</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">
                                  {order.estimatedDeliveryUtc ? new Date(order.estimatedDeliveryUtc).toLocaleString() : "Will be updated soon"}
                                </p>
                              </div>
                              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Shipping address</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">{order.shippingAddress}</p>
                              </div>
                            </div>

                            <div className="grid gap-2">
                              {["Ordered", "Processing", "Shipped", "Delivered"].map((step, index) => {
                                const isComplete = index <= progressIndex;
                                const isCurrent = index === progressIndex;

                                return (
                                  <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3" key={`${order.id}-timeline-${step}`}>
                                    <div className={`h-3 w-3 rounded-full ${isComplete ? "bg-orange-500" : "bg-slate-300"}`} />
                                    <div className="flex-1">
                                      <p className={`text-sm font-semibold ${isComplete ? "text-slate-900" : "text-slate-400"}`}>{step}</p>
                                      <p className="text-xs text-slate-500">
                                        {isCurrent
                                          ? `This order is currently ${step.toLowerCase()}.`
                                          : isComplete
                                            ? `${step} step completed.`
                                            : `${step} step pending.`}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="grid gap-4">
                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Payment</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">{order.paymentMethod}</p>
                              </div>
                              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Shipping address</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">{order.shippingAddress}</p>
                              </div>
                              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Subtotal</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">Rs. {order.originalAmount.toFixed(0)}</p>
                              </div>
                              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Total</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">Rs. {order.totalAmount.toFixed(0)}</p>
                              </div>
                            </div>

                            <div className="grid gap-3">
                              {order.items.map((item) => (
                                <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:grid-cols-[88px_minmax(0,1fr)_auto]" key={item.id}>
                                  <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                                    <img
                                      alt={item.productName}
                                      className="h-[88px] w-full object-cover"
                                      src={item.productImageUrl}
                                    />
                                  </div>
                                  <div className="grid gap-1">
                                    <h4 className="text-sm font-semibold text-slate-900">{item.productName}</h4>
                                    <p className="text-xs text-slate-500">Quantity: {item.quantity}</p>
                                    <p className="text-xs text-slate-500">Unit price: Rs. {item.unitPrice.toFixed(0)}</p>
                                  </div>
                                  <div className="text-sm font-semibold text-slate-900">
                                    Rs. {(item.quantity * item.unitPrice).toFixed(0)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
