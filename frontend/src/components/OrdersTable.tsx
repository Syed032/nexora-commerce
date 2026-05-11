import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Order } from "../api/types";
import { formatOrderStatusLabel } from "../utils/orders";

type OrdersTableProps = {
  orders: Order[];
};

function getStatusClasses(status: string) {
  switch (status) {
    case "Delivered":
      return "bg-emerald-50 text-emerald-700";
    case "Cancelled":
    case "Refunded":
      return "bg-rose-50 text-rose-700";
    case "Shipped":
    case "OutForDelivery":
      return "bg-sky-50 text-sky-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

export default function OrdersTable({ orders }: OrdersTableProps) {
  return (
    <section className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div>
          <h3 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Recent Orders</h3>
          <p className="text-xs text-slate-500">Compact view of your latest purchases</p>
        </div>
        <Link className="text-xs font-semibold text-orange-600 transition hover:text-orange-700" to="/orders">
          View all
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-slate-50">
            <tr className="text-left text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
              <th className="px-4 py-3 sm:px-5">Order ID</th>
              <th className="px-4 py-3 sm:px-5">Product</th>
              <th className="px-4 py-3 sm:px-5">Date</th>
              <th className="px-4 py-3 sm:px-5">Status</th>
              <th className="px-4 py-3 sm:px-5">Total</th>
              <th className="px-4 py-3 text-right sm:px-5">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {orders.length > 0 ? (
              orders.map((order) => (
                <tr className="text-sm text-slate-600" key={order.id}>
                  <td className="px-4 py-3.5 font-semibold text-slate-900 sm:px-5">{order.orderNumber}</td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <div className="grid gap-0.5">
                      <strong className="text-sm font-medium text-slate-900">{order.items[0]?.productName ?? "Order items"}</strong>
                      <span className="text-xs text-slate-500">{order.items.length} item(s)</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs sm:px-5">{new Date(order.placedAtUtc).toLocaleDateString()}</td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusClasses(order.status)}`}>
                      {formatOrderStatusLabel(order.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900 sm:px-5">Rs. {order.totalAmount.toFixed(0)}</td>
                  <td className="px-4 py-3.5 text-right sm:px-5">
                    <Link
                      className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 transition hover:text-orange-700"
                      to={`/orders?order=${encodeURIComponent(order.id)}&view=tracking`}
                    >
                      Track
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-4 py-6 text-center text-sm text-slate-500 sm:px-5" colSpan={6}>
                  No recent orders yet. Start shopping and your latest purchases will appear here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
