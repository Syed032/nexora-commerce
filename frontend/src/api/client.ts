import type {
  Address,
  AuthPayload,
  AuthResponse,
  Cart,
  DashboardSummary,
  DemoImportResponse,
  ForgotPasswordResponse,
  ImageUploadResponse,
  Order,
  PagedResult,
  Profile,
  Product,
  User
} from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5108/api";
const STORAGE_KEY = "secure-ordering-auth";
const AUTH_KEYS = [STORAGE_KEY, "token", "user", "role", "secure-ordering-user", "secure-ordering-role"];

const normalizeAuth = (payload: AuthPayload | null): AuthPayload | null => {
  if (!payload) {
    return null;
  }

  return {
    ...payload,
    user: {
      ...payload.user,
      permissions: Array.isArray(payload.user?.permissions) ? payload.user.permissions : []
    }
  };
};

const getAuth = (): AuthPayload | null => {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? normalizeAuth(JSON.parse(raw) as AuthPayload) : null;
};

const setAuth = (payload: AuthPayload | null) => {
  const normalized = normalizeAuth(payload);

  if (!normalized) {
    clearAuthStorage();
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
};

const clearAuthStorage = () => {
  AUTH_KEYS.forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });

  sessionStorage.clear();
};

async function send(path: string, init?: RequestInit, tokenOverride?: string | null): Promise<Response> {
  const auth = getAuth();
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...((tokenOverride ?? auth?.token) ? { Authorization: `Bearer ${tokenOverride ?? auth?.token}` } : {}),
      ...(init?.headers ?? {})
    }
  });
}

async function refreshAccessToken(): Promise<AuthPayload | null> {
  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    }
  });

  if (!response.ok) {
    setAuth(null);
    return null;
  }

  const refreshed = (await response.json()) as AuthResponse;
  const payload = normalizeAuth({
    token: refreshed.token,
    expiresAtUtc: refreshed.expiresAtUtc,
    user: refreshed.user
  });

  setAuth(payload);
  return payload;
}

async function request<T>(path: string, init?: RequestInit, allowRefresh = true): Promise<T> {
  let response = await send(path, init);

  if (
    response.status === 401 &&
    allowRefresh &&
    path !== "/auth/login" &&
    path !== "/auth/register" &&
    path !== "/auth/refresh" &&
    path !== "/auth/forgot-password" &&
    path !== "/auth/reset-password"
  ) {
    const refreshed = await refreshAccessToken();

    if (refreshed?.token) {
      response = await send(path, init, refreshed.token);
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    if (error?.errors && typeof error.errors === "object") {
      const validationMessage = Object.values(error.errors)
        .flatMap((value) => (Array.isArray(value) ? value : [String(value)]))
        .join(" ");

      throw new Error(validationMessage || `Request failed (${response.status}).`);
    }

    throw new Error(error?.message ?? `Request failed (${response.status}).`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    }),

  register: (fullName: string, email: string, password: string) =>
    request<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ fullName, email, password })
    }),

  forgotPassword: (email: string) =>
    request<ForgotPasswordResponse>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email })
    }, false),

  resetPassword: (email: string, newPassword: string) =>
    request<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, newPassword })
    }, false),

  refresh: () =>
    request<AuthResponse>("/auth/refresh", {
      method: "POST"
    }, false),

  logout: () =>
    request<void>("/auth/logout", {
      method: "POST"
    }, false),

  getProducts: (params: URLSearchParams) =>
    request<PagedResult<Product>>(`/products?${params.toString()}`),

  getProduct: (id: string) => request<Product>(`/products/${id}`),

  getWishlist: () => request<Product[]>("/wishlist"),

  addToWishlist: (productId: string) =>
    request<void>(`/wishlist/${productId}`, {
      method: "POST"
    }),

  removeFromWishlist: (productId: string) =>
    request<void>(`/wishlist/${productId}`, {
      method: "DELETE"
    }),

  submitReview: (productId: string, rating: number, comment: string) =>
    request<Product>(`/products/${productId}/reviews`, {
      method: "POST",
      body: JSON.stringify({ rating, comment })
    }),

  getCart: () => request<Cart>("/cart"),

  addToCart: (productId: string, quantity = 1) =>
    request<Cart>("/cart", {
      method: "POST",
      body: JSON.stringify({ productId, quantity })
    }),

  updateCartItem: (cartItemId: string, quantity: number) =>
    request<Cart>(`/cart/${cartItemId}`, {
      method: "PUT",
      body: JSON.stringify({ quantity })
    }),

  removeCartItem: (cartItemId: string) =>
    request<Cart>(`/cart/${cartItemId}`, { method: "DELETE" }),

  checkout: (shippingAddress: string, paymentMethod: string, addressId?: string) =>
    request<Order>("/orders/checkout", {
      method: "POST",
      body: JSON.stringify({
        shippingAddress,
        paymentMethod,
        addressId: addressId || undefined
      })
    }),

  getProfile: () => request<Profile>("/account/profile"),

  updateProfile: (fullName: string) =>
    request<Profile>("/account/profile", {
      method: "PUT",
      body: JSON.stringify({ fullName })
    }),

  getAddresses: () => request<Address[]>("/account/addresses"),

  createAddress: (address: Partial<Address>) =>
    request<Address>("/account/addresses", {
      method: "POST",
      body: JSON.stringify(address)
    }),

  updateAddress: (id: string, address: Partial<Address>) =>
    request<Address>(`/account/addresses/${id}`, {
      method: "PUT",
      body: JSON.stringify(address)
    }),

  deleteAddress: (id: string) =>
    request<void>(`/account/addresses/${id}`, {
      method: "DELETE"
    }),

  getOrders: () => request<Order[]>("/orders"),

  getDashboard: () => request<DashboardSummary>("/admin/dashboard"),
  getUsers: () => request<User[]>("/admin/users"),
  updateUserRole: (userId: string, role: string) =>
    request<User>(`/admin/users/${userId}/role`, {
      method: "PUT",
      body: JSON.stringify({ role })
    }),

  importDemoProducts: (limit = 12) =>
    request<DemoImportResponse>(`/admin/products/import-demo?limit=${limit}`, {
      method: "POST"
    }),

  uploadProductImage: async (file: File) => {
    const auth = getAuth();
    const formData = new FormData();
    formData.append("file", file);

    let response = await fetch(`${API_BASE_URL}/products/upload-image`, {
      method: "POST",
      credentials: "include",
      headers: {
        ...(auth ? { Authorization: `Bearer ${auth.token}` } : {})
      },
      body: formData
    });

    if (response.status === 401) {
      const refreshed = await refreshAccessToken();
      if (refreshed?.token) {
        response = await fetch(`${API_BASE_URL}/products/upload-image`, {
          method: "POST",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${refreshed.token}`
          },
          body: formData
        });
      }
    }

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new Error(error?.message ?? `Image upload failed (${response.status}).`);
    }

    return (await response.json()) as ImageUploadResponse;
  },

  createProduct: (product: Partial<Product>) =>
    request<Product>("/products", {
      method: "POST",
      body: JSON.stringify(product)
    }),

  updateProduct: (id: string, product: Partial<Product>) =>
    request<Product>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(product)
    }),

  deleteProduct: (id: string) =>
    request<void>(`/products/${id}`, { method: "DELETE" }),

  updateOrderStatus: (orderId: string, status: string) =>
    request<Order>(`/orders/${orderId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status })
    }),

  cancelOrder: (orderId: string) =>
    request<Order>(`/orders/${orderId}/cancel`, {
      method: "POST"
    }),

  exportOrdersCsv: async () => {
    const auth = getAuth();
    let response = await fetch(`${API_BASE_URL}/admin/orders/export`, {
      method: "GET",
      credentials: "include",
      headers: {
        ...(auth ? { Authorization: `Bearer ${auth.token}` } : {})
      }
    });

    if (response.status === 401) {
      const refreshed = await refreshAccessToken();
      if (refreshed?.token) {
        response = await fetch(`${API_BASE_URL}/admin/orders/export`, {
          method: "GET",
          credentials: "include",
          headers: {
            Authorization: `Bearer ${refreshed.token}`
          }
        });
      }
    }

    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw new Error(error?.message ?? `Export failed (${response.status}).`);
    }

    return response.blob();
  }
};

export { STORAGE_KEY, clearAuthStorage, getAuth, setAuth };




// // Importing all TypeScript types used in API responses and requests.
// // These help TypeScript understand data shapes.
// import type {
//   Address,
//   AuthPayload,
//   AuthResponse,
//   Cart,
//   DashboardSummary,
//   DemoImportResponse,
//   ForgotPasswordResponse,
//   ImageUploadResponse,
//   Order,
//   PagedResult,
//   Profile,
//   Product,
//   User
// } from "./types";

// // Backend API base URL.
// // Reads from .env file.
// // Fallback URL used if env variable is missing.
// const API_BASE_URL =
//   import.meta.env.VITE_API_BASE_URL
//   ?? "http://localhost:5108/api";

// // LocalStorage key used to store logged-in user auth data.
// const STORAGE_KEY = "secure-ordering-auth";

// // All auth-related storage keys.
// // Used while clearing login/session data.
// const AUTH_KEYS = [
//   STORAGE_KEY,
//   "token",
//   "user",
//   "role",
//   "secure-ordering-user",
//   "secure-ordering-role"
// ];

// // Makes sure permissions array always exists.
// // Prevents frontend crashes if permissions are missing.
// const normalizeAuth = (
//   payload: AuthPayload | null
// ): AuthPayload | null => {

//   // If payload is null, return null.
//   if (!payload) {
//     return null;
//   }

//   // Return normalized auth object.
//   return {
//     ...payload,

//     // Normalize user object.
//     user: {
//       ...payload.user,

//       // Ensure permissions is always an array.
//       permissions:
//         Array.isArray(payload.user?.permissions)
//           ? payload.user.permissions
//           : []
//     }
//   };
// };

// // Reads logged-in user auth data from localStorage.
// const getAuth = (): AuthPayload | null => {

//   // Get raw JSON string from localStorage.
//   const raw = localStorage.getItem(STORAGE_KEY);

//   // Convert JSON string back into object.
//   return raw
//     ? normalizeAuth(JSON.parse(raw) as AuthPayload)
//     : null;
// };

// // Saves auth data into localStorage.
// const setAuth = (payload: AuthPayload | null) => {

//   // Normalize auth data before saving.
//   const normalized = normalizeAuth(payload);

//   // If payload is null, clear auth storage.
//   if (!normalized) {
//     clearAuthStorage();
//     return;
//   }

//   // Save auth data in localStorage.
//   localStorage.setItem(
//     STORAGE_KEY,
//     JSON.stringify(normalized));
// };

// // Clears all auth/session storage data.
// const clearAuthStorage = () => {

//   // Remove all auth keys from storage.
//   AUTH_KEYS.forEach((key) => {
//     localStorage.removeItem(key);
//     sessionStorage.removeItem(key);
//   });

//   // Clears remaining session storage data.
//   sessionStorage.clear();
// };

// // Generic fetch helper function.
// // Used internally by request() method.
// async function send(
//   path: string,
//   init?: RequestInit,
//   tokenOverride?: string | null
// ): Promise<Response> {

//   // Get currently logged-in user auth data.
//   const auth = getAuth();

//   // Send HTTP request.
//   return fetch(`${API_BASE_URL}${path}`, {
//     ...init,

//     // Send cookies if needed.
//     credentials: "include",

//     headers: {
//       // Default content type.
//       "Content-Type": "application/json",

//       // Add JWT token if available.
//       ...(
//         (tokenOverride ?? auth?.token)
//           ? {
//               Authorization:
//                 `Bearer ${tokenOverride ?? auth?.token}`
//             }
//           : {}
//       ),

//       // Merge custom headers.
//       ...(init?.headers ?? {})
//     }
//   });
// }

// // Refreshes expired JWT token automatically.
// async function refreshAccessToken(): Promise<AuthPayload | null> {

//   // Call refresh token API.
//   const response = await fetch(
//     `${API_BASE_URL}/auth/refresh`,
//     {
//       method: "POST",
//       credentials: "include",

//       headers: {
//         "Content-Type": "application/json"
//       }
//     });

//   // If refresh fails:
//   if (!response.ok) {

//     // Logout user.
//     setAuth(null);

//     return null;
//   }

//   // Read refreshed token response.
//   const refreshed =
//     (await response.json()) as AuthResponse;

//   // Convert backend response into frontend auth format.
//   const payload = normalizeAuth({
//     token: refreshed.token,
//     expiresAtUtc: refreshed.expiresAtUtc,
//     user: refreshed.user
//   });

//   // Save new token.
//   setAuth(payload);

//   return payload;
// }

// // Main reusable API request helper.
// // Handles:
// // - API calls
// // - token sending
// // - auto refresh token
// // - error handling
// async function request<T>(
//   path: string,
//   init?: RequestInit,
//   allowRefresh = true
// ): Promise<T> {

//   // Send API request.
//   let response = await send(path, init);

//   // If token expired:
//   if (
//     response.status === 401 &&
//     allowRefresh &&
//     path !== "/auth/login" &&
//     path !== "/auth/register" &&
//     path !== "/auth/refresh" &&
//     path !== "/auth/forgot-password" &&
//     path !== "/auth/reset-password"
//   ) {

//     // Try refreshing token.
//     const refreshed = await refreshAccessToken();

//     // Retry request using new token.
//     if (refreshed?.token) {
//       response = await send(
//         path,
//         init,
//         refreshed.token);
//     }
//   }

//   // If request still failed:
//   if (!response.ok) {

//     // Try reading backend error response.
//     const error =
//       await response.json().catch(() => null);

//     // Handle validation errors.
//     if (
//       error?.errors &&
//       typeof error.errors === "object"
//     ) {

//       // Combine validation messages.
//       const validationMessage =
//         Object.values(error.errors)
//           .flatMap((value) =>
//             Array.isArray(value)
//               ? value
//               : [String(value)])
//           .join(" ");

//       throw new Error(
//         validationMessage
//         || `Request failed (${response.status}).`);
//     }

//     // Throw normal error message.
//     throw new Error(
//       error?.message
//       ?? `Request failed (${response.status}).`);
//   }

//   // If response has no content.
//   if (response.status === 204) {
//     return undefined as T;
//   }

//   // Return JSON response.
//   return (await response.json()) as T;
// }

// // Main API object.
// // Contains all frontend API functions.
// export const api = {

//   // Login API.
//   login: (email: string, password: string) =>
//     request<AuthResponse>("/auth/login", {
//       method: "POST",
//       body: JSON.stringify({ email, password })
//     }),

//   // Register API.
//   register: (
//     fullName: string,
//     email: string,
//     password: string
//   ) =>
//     request<AuthResponse>("/auth/register", {
//       method: "POST",
//       body: JSON.stringify({
//         fullName,
//         email,
//         password
//       })
//     }),

//   // Forgot password API.
//   forgotPassword: (email: string) =>
//     request<ForgotPasswordResponse>(
//       "/auth/forgot-password",
//       {
//         method: "POST",
//         body: JSON.stringify({ email })
//       },
//       false),

//   // Reset password API.
//   resetPassword: (
//     email: string,
//     newPassword: string
//   ) =>
//     request<{ message: string }>(
//       "/auth/reset-password",
//       {
//         method: "POST",
//         body: JSON.stringify({
//           email,
//           newPassword
//         })
//       },
//       false),

//   // Refresh JWT token API.
//   refresh: () =>
//     request<AuthResponse>(
//       "/auth/refresh",
//       {
//         method: "POST"
//       },
//       false),

//   // Logout API.
//   logout: () =>
//     request<void>(
//       "/auth/logout",
//       {
//         method: "POST"
//       },
//       false),

//   // Get paginated products list.
//   getProducts: (params: URLSearchParams) =>
//     request<PagedResult<Product>>(
//       `/products?${params.toString()}`),

//   // Get single product details.
//   getProduct: (id: string) =>
//     request<Product>(`/products/${id}`),

//   // Get wishlist products.
//   getWishlist: () =>
//     request<Product[]>("/wishlist"),

//   // Add product to wishlist.
//   addToWishlist: (productId: string) =>
//     request<void>(
//       `/wishlist/${productId}`,
//       {
//         method: "POST"
//       }),

//   // Remove product from wishlist.
//   removeFromWishlist: (productId: string) =>
//     request<void>(
//       `/wishlist/${productId}`,
//       {
//         method: "DELETE"
//       }),

//   // Submit product review.
//   submitReview: (
//     productId: string,
//     rating: number,
//     comment: string
//   ) =>
//     request<Product>(
//       `/products/${productId}/reviews`,
//       {
//         method: "POST",
//         body: JSON.stringify({
//           rating,
//           comment
//         })
//       }),

//   // Get shopping cart.
//   getCart: () =>
//     request<Cart>("/cart"),

//   // Add product to cart.
//   addToCart: (
//     productId: string,
//     quantity = 1
//   ) =>
//     request<Cart>(
//       "/cart",
//       {
//         method: "POST",
//         body: JSON.stringify({
//           productId,
//           quantity
//         })
//       }),

//   // Update cart item quantity.
//   updateCartItem: (
//     cartItemId: string,
//     quantity: number
//   ) =>
//     request<Cart>(
//       `/cart/${cartItemId}`,
//       {
//         method: "PUT",
//         body: JSON.stringify({ quantity })
//       }),

//   // Remove item from cart.
//   removeCartItem: (cartItemId: string) =>
//     request<Cart>(
//       `/cart/${cartItemId}`,
//       {
//         method: "DELETE"
//       }),

//   // Checkout/order creation API.
//   checkout: (
//     shippingAddress: string,
//     paymentMethod: string,
//     addressId?: string
//   ) =>
//     request<Order>(
//       "/orders/checkout",
//       {
//         method: "POST",
//         body: JSON.stringify({
//           shippingAddress,
//           paymentMethod,
//           addressId: addressId || undefined
//         })
//       }),

//   // Get logged-in user profile.
//   getProfile: () =>
//     request<Profile>("/account/profile"),

//   // Update user profile.
//   updateProfile: (fullName: string) =>
//     request<Profile>(
//       "/account/profile",
//       {
//         method: "PUT",
//         body: JSON.stringify({ fullName })
//       }),

//   // Get saved addresses.
//   getAddresses: () =>
//     request<Address[]>("/account/addresses"),

//   // Create new address.
//   createAddress: (address: Partial<Address>) =>
//     request<Address>(
//       "/account/addresses",
//       {
//         method: "POST",
//         body: JSON.stringify(address)
//       }),

//   // Update address.
//   updateAddress: (
//     id: string,
//     address: Partial<Address>
//   ) =>
//     request<Address>(
//       `/account/addresses/${id}`,
//       {
//         method: "PUT",
//         body: JSON.stringify(address)
//       }),

//   // Delete address.
//   deleteAddress: (id: string) =>
//     request<void>(
//       `/account/addresses/${id}`,
//       {
//         method: "DELETE"
//       }),

//   // Get user orders.
//   getOrders: () =>
//     request<Order[]>("/orders"),

//   // Admin dashboard API.
//   getDashboard: () =>
//     request<DashboardSummary>("/admin/dashboard"),

//   // Get all users (admin).
//   getUsers: () =>
//     request<User[]>("/admin/users"),

//   // Update user role.
//   updateUserRole: (
//     userId: string,
//     role: string
//   ) =>
//     request<User>(
//       `/admin/users/${userId}/role`,
//       {
//         method: "PUT",
//         body: JSON.stringify({ role })
//       }),

//   // Import demo products from DummyJSON.
//   importDemoProducts: (limit = 12) =>
//     request<DemoImportResponse>(
//       `/admin/products/import-demo?limit=${limit}`,
//       {
//         method: "POST"
//       }),

//   // Upload product image API.
//   uploadProductImage: async (file: File) => {

//     // Get logged-in auth data.
//     const auth = getAuth();

//     // Create form data for file upload.
//     const formData = new FormData();

//     // Add file into form data.
//     formData.append("file", file);

//     // Upload image request.
//     let response = await fetch(
//       `${API_BASE_URL}/products/upload-image`,
//       {
//         method: "POST",
//         credentials: "include",

//         headers: {
//           ...(auth
//             ? {
//                 Authorization:
//                   `Bearer ${auth.token}`
//               }
//             : {})
//         },

//         body: formData
//       });

//     // If token expired:
//     if (response.status === 401) {

//       // Refresh token.
//       const refreshed =
//         await refreshAccessToken();

//       // Retry upload using new token.
//       if (refreshed?.token) {
//         response = await fetch(
//           `${API_BASE_URL}/products/upload-image`,
//           {
//             method: "POST",
//             credentials: "include",

//             headers: {
//               Authorization:
//                 `Bearer ${refreshed.token}`
//             },

//             body: formData
//           });
//       }
//     }

//     // If upload failed:
//     if (!response.ok) {

//       const error =
//         await response.json().catch(() => null);

//       throw new Error(
//         error?.message
//         ?? `Image upload failed (${response.status}).`);
//     }

//     // Return uploaded image response.
//     return (await response.json())
//       as ImageUploadResponse;
//   }
// };