export type User = {
  id: string;
  fullName: string;
  email: string;
  role: "Admin" | "Customer";
  createdAtUtc: string;
  permissions: string[];
};

export type Address = {
  id: string;
  label: string;
  recipientName: string;
  phoneNumber: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  formattedAddress: string;
};

export type Profile = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  createdAtUtc: string;
  addresses: Address[];
};

export type AuthResponse = {
  token: string;
  expiresAtUtc: string;
  user: User;
};

export type ForgotPasswordResponse = {
  message: string;
  email?: string | null;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  brand: string;
  price: number;
  rating: number;
  stockQuantity: number;
  imageUrl: string;
  isActive: boolean;
  reviewCount: number;
  isWishlisted: boolean;
  canReview: boolean;
  reviews: ProductReview[];
};

export type ProductReview = {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAtUtc: string;
  isVerifiedPurchase: boolean;
};

export type PagedResult<T> = {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type CartItem = {
  id: string;
  productId: string;
  name: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type Cart = {
  items: CartItem[];
  grandTotal: number;
  totalItems: number;
};

export type OrderItem = {
  id: string;
  productId: string;
  productName: string;
  productImageUrl: string;
  quantity: number;
  unitPrice: number;
};

export type Order = {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  orderNumber: string;
  status: string;
  internalStatus: string;
  customerStatus: string;
  internalStatusTone: string;
  customerStatusTone: string;
  customerCurrentStepIndex: number;
  showCustomerTracker: boolean;
  customerFlow: string[];
  allowedNextInternalStatuses: string[];
  originalAmount: number;
  totalAmount: number;
  shippingAddress: string;
  paymentMethod: string;
  placedAtUtc: string;
  estimatedDeliveryUtc?: string | null;
  items: OrderItem[];
};

export type DashboardSummary = {
  totalUsers: number;
  totalProducts: number;
  lowStockProducts: number;
  totalOrders: number;
  revenue: number;
};

export type DemoImportResponse = {
  message: string;
  importedCount: number;
  skippedCount: number;
};

export type ImageUploadResponse = {
  imageUrl: string;
  fileName: string;
};

export type AuthPayload = {
  token: string;
  expiresAtUtc?: string;
  user: User;
};
