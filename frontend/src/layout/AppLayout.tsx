import { BarChart3, LayoutDashboard, Package, ReceiptText, Settings, Users } from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { Order, Product, User } from "../api/types";
import { useAuth } from "../features/auth/AuthContext";
import { useCart } from "../features/cart/CartContext";

type AdminSearchResult = {
  id: string;
  label: string;
  secondary: string;
  to: string;
  type: "Customer" | "Order" | "Product" | "User";
};

const ADMIN_SETTINGS_EVENT = "secure-ordering-admin-settings-changed";
const ADMIN_THEME_KEY = "secure-ordering-admin-theme";
const ADMIN_COMPACT_SIDEBAR_KEY = "secure-ordering-admin-compact-sidebar";
type AdminUiSettings = {
  compactSidebar: boolean;
  theme: "light" | "dark";
};

function readBooleanSetting(key: string, fallback: boolean) {
  const value = localStorage.getItem(key);
  if (value === null) {
    return fallback;
  }

  return value === "true";
}

function readAdminUiSettings(): AdminUiSettings {
  return {
    compactSidebar: readBooleanSetting(ADMIN_COMPACT_SIDEBAR_KEY, false),
    theme: localStorage.getItem(ADMIN_THEME_KEY) === "dark" ? "dark" : "light"
  };
}

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const [headerSearch, setHeaderSearch] = useState("");
  const [adminSearch, setAdminSearch] = useState("");
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminUsers, setAdminUsers] = useState<User[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminUiSettings, setAdminUiSettings] = useState<AdminUiSettings>(() => readAdminUiSettings());
  const [isAdminSearchOpen, setIsAdminSearchOpen] = useState(false);
  const adminSearchRef = useRef<HTMLDivElement | null>(null);
  const permissions = user?.permissions ?? [];
  const isAuthPage = location.pathname === "/login" || location.pathname === "/register";
  const isPasswordPage = location.pathname === "/forgot-password" || location.pathname === "/reset-password";
  const isAdminArea = location.pathname.startsWith("/admin") && user?.role === "Admin";
  const isLandingPage = location.pathname === "/";
  const isCustomerWorkspace =
    user?.role === "Customer" &&
    (["/shop", "/wishlist", "/orders", "/cart", "/profile", "/settings"].includes(location.pathname) ||
      location.pathname.startsWith("/products/"));
  const homeRoute = user?.role === "Admin" ? "/admin" : "/shop";
  const canManageProducts = permissions.includes("products.write");
  const canManageUsers = permissions.includes("users.manage");
  const canManageOrders = permissions.includes("orders.manage");
  const canViewReports = permissions.includes("reports.view");
  const adminPageTitle =
    location.pathname === "/admin/products"
      ? "Products"
      : location.pathname === "/admin/users"
        ? "Users"
        : location.pathname === "/admin/orders"
          ? "Orders"
          : location.pathname === "/admin/reports"
              ? "Reports"
              : location.pathname === "/admin/settings"
                ? "Settings"
                : "Dashboard";
  const adminNavItems = [
    canViewReports ? { label: "Dashboard", to: "/admin", icon: LayoutDashboard, end: true } : null,
    canManageProducts ? { label: "Products", to: "/admin/products", icon: Package } : null,
    canManageUsers ? { label: "Users", to: "/admin/users", icon: Users } : null,
    canManageOrders ? { label: "Orders", to: "/admin/orders", icon: ReceiptText } : null,
    canViewReports ? { label: "Reports", to: "/admin/reports", icon: BarChart3 } : null,
    canViewReports ? { label: "Settings", to: "/admin/settings", icon: Settings } : null
  ].filter(Boolean) as Array<{
    end?: boolean;
    icon: typeof LayoutDashboard;
    label: string;
    to: string;
  }>;

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  useEffect(() => {
    if (!isAdminArea || !user) {
      return;
    }

    Promise.all([
      api.getProducts(new URLSearchParams({ pageNumber: "1", pageSize: "50" })),
      api.getUsers(),
      api.getOrders()
    ])
      .then(([products, users, orders]) => {
        setAdminProducts(products.items);
        setAdminUsers(users);
        setAdminOrders(orders);
      })
      .catch(() => undefined);
  }, [isAdminArea, user]);

  useEffect(() => {
    if (!isAdminArea) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;

      if (adminSearchRef.current && !adminSearchRef.current.contains(target)) {
        setIsAdminSearchOpen(false);
      }

    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isAdminArea]);

  useEffect(() => {
    const syncAdminUiSettings = () => {
      const next = readAdminUiSettings();
      setAdminUiSettings(next);
      document.documentElement.dataset.theme = next.theme;
    };

    syncAdminUiSettings();

    window.addEventListener(ADMIN_SETTINGS_EVENT, syncAdminUiSettings);
    window.addEventListener("storage", syncAdminUiSettings);

    return () => {
      window.removeEventListener(ADMIN_SETTINGS_EVENT, syncAdminUiSettings);
      window.removeEventListener("storage", syncAdminUiSettings);
    };
  }, []);

  const adminSearchResults = useMemo<AdminSearchResult[]>(() => {
    const value = adminSearch.trim().toLowerCase();

    if (!value) {
      return [];
    }

    const orders = adminOrders
      .filter(
        (order) =>
          order.orderNumber.toLowerCase().includes(value) ||
          order.customerName.toLowerCase().includes(value) ||
          order.customerEmail.toLowerCase().includes(value)
      )
      .slice(0, 4)
      .map((order) => ({
        id: `order-${order.id}`,
        label: order.orderNumber,
        secondary: `${order.customerName} • Rs. ${order.totalAmount.toFixed(0)}`,
        to: "/admin/orders",
        type: "Order" as const
      }));

    const customers = adminOrders
      .filter(
        (order) =>
          order.customerName.toLowerCase().includes(value) ||
          order.customerEmail.toLowerCase().includes(value)
      )
      .filter(
        (order, index, source) =>
          source.findIndex((candidate) => candidate.customerEmail === order.customerEmail) === index
      )
      .slice(0, 3)
      .map((order) => ({
        id: `customer-${order.customerEmail}`,
        label: order.customerName,
        secondary: order.customerEmail,
        to: "/admin/orders",
        type: "Customer" as const
      }));

    const users = adminUsers
      .filter(
        (candidate) =>
          candidate.fullName.toLowerCase().includes(value) ||
          candidate.email.toLowerCase().includes(value)
      )
      .slice(0, 3)
      .map((candidate) => ({
        id: `user-${candidate.id}`,
        label: candidate.fullName,
        secondary: candidate.email,
        to: "/admin/users",
        type: "User" as const
      }));

    const products = adminProducts
      .filter(
        (product) =>
          product.name.toLowerCase().includes(value) ||
          product.brand.toLowerCase().includes(value)
      )
      .slice(0, 4)
      .map((product) => ({
        id: `product-${product.id}`,
        label: product.name,
        secondary: `${product.brand} • Rs. ${product.price.toFixed(0)}`,
        to: "/admin/products",
        type: "Product" as const
      }));

    return [...orders, ...customers, ...users, ...products].slice(0, 8);
  }, [adminOrders, adminProducts, adminSearch, adminUsers]);

  const handleStoreSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalized = headerSearch.trim();
    if (!normalized) {
      navigate("/shop");
      return;
    }

    navigate(`/shop?search=${encodeURIComponent(normalized)}`);
  };

  if (isLandingPage || isAuthPage || isPasswordPage || isCustomerWorkspace) {
    return <Outlet />;
  }

  if (isAdminArea && user) {
    return (
      <div className="app-shell admin-app-shell compact-admin-shell">
        <div className={`admin-workspace compact-admin-workspace ${adminUiSettings.compactSidebar ? "admin-workspace-collapsed" : ""}`}>
          <aside className={`admin-sidebar compact-admin-sidebar ${adminUiSettings.compactSidebar ? "admin-sidebar-collapsed" : ""}`}>
            <NavLink className="brand brand-block admin-brand compact-admin-brand" to={homeRoute}>
              <span className="brand-mark">SP</span>
              <span>
                <strong>Secure Ordering</strong>
                <small>Admin workspace</small>
              </span>
            </NavLink>

            <div className="admin-sidebar-copy compact-admin-copy">
              <p className="eyebrow">Admin Panel</p>
              <h2>Compact business control for catalog, users, orders, and offers.</h2>
            </div>

            <nav className="admin-sidebar-nav compact-admin-nav">
              {adminNavItems.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink className="admin-nav-link" end={item.end} key={item.label} to={item.to}>
                    <span className="admin-nav-link-icon">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="admin-sidebar-footer compact-admin-footer">
              <div className="admin-profile-mini">
                <div className="admin-profile-avatar">{user.fullName.charAt(0).toUpperCase()}</div>
                <div>
                  <span>{user.fullName}</span>
                  <small>{user.role} Access</small>
                </div>
              </div>
              <button className="ghost-button admin-logout" onClick={() => void handleLogout()}>
                Logout
              </button>
            </div>
          </aside>

          <div className="admin-content compact-admin-content">
            <header className="admin-topbar compact-admin-topbar">
              <div>
                <p className="eyebrow">Workspace</p>
                <h1>{adminPageTitle}</h1>
              </div>
              <div className="admin-topbar-actions">
                <div className="admin-topbar-search" ref={adminSearchRef}>
                  <input
                    onChange={(event) => {
                      setAdminSearch(event.target.value);
                      setIsAdminSearchOpen(Boolean(event.target.value.trim()));
                    }}
                    onFocus={() => setIsAdminSearchOpen(Boolean(adminSearch.trim()))}
                    placeholder="Search products, orders, or users"
                    value={adminSearch}
                  />
                  <div className={`admin-search-dropdown ${isAdminSearchOpen && adminSearchResults.length > 0 ? "open" : ""}`}>
                    {adminSearchResults.map((result) => (
                      <button
                        className="admin-search-result"
                        key={result.id}
                        onClick={() => {
                          navigate(result.to);
                          setIsAdminSearchOpen(false);
                          setAdminSearch("");
                        }}
                        type="button"
                      >
                        <span className="admin-search-badge">{result.type}</span>
                        <span className="admin-search-copy">
                          <strong>{result.label}</strong>
                          <small>{result.secondary}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="admin-topbar-user">
                  <div className="admin-profile-avatar">{user.fullName.charAt(0).toUpperCase()}</div>
                  <div>
                    <span>{user.fullName}</span>
                    <small>Administrator</small>
                  </div>
                </div>
              </div>
            </header>

            <main className="admin-page-shell compact-admin-page-shell">
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell compact-shop-shell">
      <header className="topbar compact-topbar storefront-topbar">
        <div className="storefront-utility-bar">
          <div className="storefront-utility-inner">
            <span>Top deals, wishlist savings, secure checkout, and live order tracking</span>
            <div className="storefront-utility-pills">
              <span>Fast delivery</span>
              <span>Trusted payments</span>
              <span>Easy returns</span>
            </div>
          </div>
        </div>

        <div className="topbar-inner compact-topbar-inner storefront-topbar-inner">
          <div className="storefront-brand-row">
            <NavLink className="brand brand-block compact-brand-block storefront-brand-block" to={homeRoute}>
              <span className="brand-mark">SP</span>
              <span>
                <strong>Secure Ordering</strong>
                <small>Customer storefront</small>
              </span>
            </NavLink>

            <div className="storefront-header-copy">
              <span>Orders, wishlist, and checkout in one place</span>
            </div>
          </div>

          {user ? (
            <>
              {user.role === "Customer" && (
                <form className="storefront-search" onSubmit={handleStoreSearch}>
                  <input
                    onChange={(event) => setHeaderSearch(event.target.value)}
                    placeholder="Search for products, brands, and categories"
                    value={headerSearch}
                  />
                  <button className="primary-button" type="submit">
                    Search
                  </button>
                </form>
              )}

              <div className="storefront-nav-band">
                <nav className="nav-links nav-links-pills compact-nav-links storefront-nav-links">
                  {user.role === "Customer" && (
                    <>
                      <NavLink className="nav-pill" to="/shop">
                        All Products
                      </NavLink>
                      <NavLink className="nav-pill" to="/wishlist">
                        Wishlist
                      </NavLink>
                      <NavLink className="nav-pill" to="/orders">
                        Orders
                      </NavLink>
                      <NavLink className="nav-pill" to="/profile">
                        Profile
                      </NavLink>
                      <NavLink className="nav-pill nav-pill-emphasis" to="/cart">
                        Cart
                        <span className="count-badge">{cart.totalItems}</span>
                      </NavLink>
                    </>
                  )}

                  {user.role === "Admin" && (
                    <>
                      {canViewReports && (
                        <NavLink className="nav-pill" to="/admin">
                          Dashboard
                        </NavLink>
                      )}
                      {canManageProducts && (
                        <NavLink className="nav-pill" to="/admin/products">
                          Products
                        </NavLink>
                      )}
                      {canManageUsers && (
                        <NavLink className="nav-pill" to="/admin/users">
                          Users
                        </NavLink>
                      )}
                      {canManageOrders && (
                        <NavLink className="nav-pill" to="/admin/orders">
                          Orders
                        </NavLink>
                      )}
                    </>
                  )}
                </nav>

                {user.role === "Customer" && (
                  <div className="storefront-nav-trust">
                    <span>Top rated picks</span>
                    <span>Price-based checkout</span>
                    <span>Easy checkout</span>
                  </div>
                )}
              </div>

              <div className="nav-actions compact-nav-actions storefront-nav-actions">
                <div className="user-pill compact-user-pill storefront-user-pill">
                  <span>{user.fullName}</span>
                  <small>{user.role === "Customer" ? "Customer access" : `${user.role} Access`}</small>
                </div>
                <button className="ghost-button" onClick={() => void handleLogout()}>
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="nav-actions compact-nav-actions">
              <NavLink className="ghost-button" to="/login">
                Login
              </NavLink>
              <NavLink className="primary-button" to="/register">
                Create account
              </NavLink>
            </div>
          )}
        </div>
      </header>

      <main className="page-shell compact-page-shell">
        <Outlet />
      </main>

      <footer className="app-footer storefront-footer">
        <div className="app-footer-inner storefront-footer-inner">
          <div className="storefront-footer-brand">
            <div className="storefront-footer-mark">SP</div>
            <div>
              <strong>Secure Ordering</strong>
              <p>Clean commerce flow for browsing products, saving favorites, and placing orders faster.</p>
            </div>
          </div>

          <div className="storefront-footer-links">
            <div>
              <span>Store</span>
              <NavLink to="/shop">All Products</NavLink>
              <NavLink to="/wishlist">Wishlist</NavLink>
            </div>
            <div>
              <span>Account</span>
              <NavLink to="/orders">Orders</NavLink>
              <NavLink to="/profile">Profile</NavLink>
            </div>
          </div>

          <div className="storefront-footer-meta">
            <span>Ready for secure ordering</span>
            <small>Cart, checkout, reviews, and customer order tracking are all available here.</small>
          </div>
        </div>
      </footer>
    </div>
  );
}

