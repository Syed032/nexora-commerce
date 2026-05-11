import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { Order } from "../api/types";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastContext";
import { formatOrderStatusLabel, getAdminOrderStatusOptions } from "../utils/orders";

type PendingStatusChange = {
  order: Order;
  status: string;
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [pendingStatusChange, setPendingStatusChange] = useState<PendingStatusChange | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [search, setSearch] = useState("");
  const { showToast } = useToast();

  const loadOrders = async () => {
    setIsLoadingOrders(true);

    try {
      const response = await api.getOrders();
      setOrders(response);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  useEffect(() => {
    loadOrders().catch(() => undefined);
  }, []);

  const filteredOrders = orders.filter((order) => {
    const value = search.trim().toLowerCase();
    if (!value) {
      return true;
    }

    return (
      order.orderNumber.toLowerCase().includes(value) ||
      order.customerName.toLowerCase().includes(value) ||
      order.customerEmail.toLowerCase().includes(value) ||
      order.status.toLowerCase().includes(value)
    );
  });

  const handleStatusUpdate = async () => {
    if (!pendingStatusChange) {
      return;
    }

    setIsUpdatingStatus(true);

    try {
      await api.updateOrderStatus(pendingStatusChange.order.id, pendingStatusChange.status);
      showToast({
        title: "Order updated",
        message: `${pendingStatusChange.order.orderNumber} is now ${formatOrderStatusLabel(pendingStatusChange.status)}.`,
        tone: "success"
      });
      setPendingStatusChange(null);
      await loadOrders();
    } catch (error) {
      showToast({
        title: "Status update failed",
        message: error instanceof Error ? error.message : "Unable to update order status.",
        tone: "error"
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleExportOrders = async () => {
    setIsExporting(true);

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
      setIsExporting(false);
    }
  };

  return (
    <section className="stack-large admin-orders-page">
      <div className="admin-page-header">
        <div>
          <p className="eyebrow">Fulfillment Desk</p>
          <h1>Order management</h1>
          <p className="muted-text">Track order lifecycle and update delivery progress cleanly.</p>
        </div>
        <div className="admin-header-metrics">
          <div className="admin-mini-stat">
            <span>Total Orders</span>
            <strong>{orders.length}</strong>
          </div>
          <div className="admin-mini-stat">
            <span>Visible Rows</span>
            <strong>{filteredOrders.length}</strong>
          </div>
        </div>
      </div>

      <section className="panel stack-medium admin-table-panel">
        <div className="admin-section-heading">
          <div>
            <h2>Order queue</h2>
            <p className="muted-text">Search customers and move orders through the workflow.</p>
          </div>
          <div className="inline-action-row admin-orders-toolbar">
            <input
              className="admin-table-search"
              placeholder="Search by customer, status, or order number"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button className="ghost-button admin-orders-export" disabled={isExporting} onClick={handleExportOrders} type="button">
              {isExporting ? "Exporting..." : "Export CSV"}
            </button>
          </div>
        </div>

        <div className="admin-table">
          <div className="admin-table-head admin-orders-table">
            <span>Order</span>
            <span>Customer</span>
            <span>Status</span>
            <span>Total</span>
            <span>Address</span>
            <span>Update</span>
          </div>

          <div className="admin-table-body">
            {isLoadingOrders &&
              Array.from({ length: 5 }).map((_, index) => (
                <div className="admin-table-row admin-orders-table admin-skeleton-row" key={`order-skeleton-${index}`}>
                  <div className="admin-table-primary">
                    <span className="skeleton-block skeleton-line-lg" />
                    <span className="skeleton-block skeleton-line-sm" />
                  </div>
                  <div className="admin-table-primary">
                    <span className="skeleton-block skeleton-line-lg" />
                    <span className="skeleton-block skeleton-line-sm" />
                  </div>
                  <span className="skeleton-block skeleton-pill" />
                  <span className="skeleton-block skeleton-line-sm" />
                  <span className="skeleton-block skeleton-line-lg" />
                  <span className="skeleton-block skeleton-button" />
                </div>
              ))}

            {!isLoadingOrders &&
              filteredOrders.map((order) => (
                <div className="admin-table-row admin-orders-table" key={order.id}>
                  <div className="admin-table-primary">
                    <strong className="admin-order-number">{order.orderNumber}</strong>
                    <small>{new Date(order.placedAtUtc).toLocaleString()}</small>
                  </div>
                  <div className="admin-table-primary admin-order-customer">
                    <strong>{order.customerName}</strong>
                    <small>{order.customerEmail}</small>
                  </div>
                  <span className={`admin-status-badge admin-order-status ${statusToneClass(order.status)}`}>
                    {formatOrderStatusLabel(order.status)}
                  </span>
                  <strong>Rs. {order.totalAmount.toFixed(0)}</strong>
                  <span className="admin-address-text admin-order-address">{order.shippingAddress}</span>
                  <select
                    className="admin-order-select"
                    onChange={(event) =>
                      setPendingStatusChange({
                        order,
                        status: event.target.value
                      })
                    }
                    value={pendingStatusChange?.order.id === order.id ? pendingStatusChange.status : order.status}
                  >
                    {getAdminOrderStatusOptions().map((status) => (
                      <option key={status} value={status}>
                        {formatOrderStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

            {!isLoadingOrders && filteredOrders.length === 0 && (
              <div className="admin-empty-state">
                <strong>No orders found</strong>
                <span>Try another search to find the order you want to update.</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <ConfirmDialog
        confirmLabel={isUpdatingStatus ? "Updating..." : "Confirm status"}
        isOpen={pendingStatusChange !== null}
        isProcessing={isUpdatingStatus}
        message={
          pendingStatusChange
            ? `${pendingStatusChange.order.orderNumber} will be updated to ${formatOrderStatusLabel(pendingStatusChange.status)}.`
            : ""
        }
        onCancel={() => {
          if (!isUpdatingStatus) {
            setPendingStatusChange(null);
          }
        }}
        onConfirm={handleStatusUpdate}
        title="Update order status?"
      />
    </section>
  );
}

function statusToneClass(status: string) {
  switch (status) {
    case "Delivered":
      return "status-success";
    case "Cancelled":
    case "Refunded":
      return "status-danger";
    case "Packed":
    case "Processing":
    case "Shipped":
      return "status-info";
    default:
      return "status-warning";
  }
}
