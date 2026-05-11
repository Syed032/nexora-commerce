export const orderStatusOptions = [
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled"
] as const;

const allowedOrderStatusTransitions: Record<string, string[]> = {
  Processing: ["Shipped", "Cancelled"],
  Shipped: ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
};

export function getAllowedOrderStatusOptions(currentStatus: string) {
  return [currentStatus, ...(allowedOrderStatusTransitions[currentStatus] ?? [])];
}

export function getAdminOrderStatusOptions() {
  return [...orderStatusOptions];
}

export function formatOrderStatusLabel(status: string) {
  return status.replace(/([a-z])([A-Z])/g, "$1 $2");
}
