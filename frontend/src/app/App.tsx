import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import AppLayout from "../layout/AppLayout";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import AdminOrdersPage from "../pages/AdminOrdersPage";
import AdminProductsPage from "../pages/AdminProductsPage";
import AdminReportsPage from "../pages/AdminReportsPage";
import AdminSettingsPage from "../pages/AdminSettingsPage";
import AdminUsersPage from "../pages/AdminUsersPage";
import CartPage from "../pages/CartPage";
import CustomerDashboard from "../pages/CustomerDashboard";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import OrdersPage from "../pages/OrdersPage";
import ProfilePage from "../pages/ProfilePage";
import ProductDetailsPage from "../pages/ProductDetailsPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";
import RegisterPage from "../pages/RegisterPage";
import SettingsPage from "../pages/SettingsPage";
import WishlistPage from "../pages/WishlistPage";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="/products/:id" element={<ProductDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route element={<ProtectedRoute requiredRole="Customer" />}>
          <Route path="/shop" element={<CustomerDashboard />} />
          <Route path="/dashboard" element={<Navigate replace to="/shop" />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
        </Route>

        <Route element={<ProtectedRoute requiredRole="Admin" requiredPermission="reports.view" />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
        </Route>
        <Route element={<ProtectedRoute requiredRole="Admin" requiredPermission="products.write" />}>
          <Route path="/admin/products" element={<AdminProductsPage />} />
        </Route>
        <Route element={<ProtectedRoute requiredRole="Admin" requiredPermission="users.manage" />}>
          <Route path="/admin/users" element={<AdminUsersPage />} />
        </Route>
        <Route element={<ProtectedRoute requiredRole="Admin" requiredPermission="orders.manage" />}>
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
        </Route>
        <Route path="*" element={<Navigate replace to="/" />} />
      </Route>
    </Routes>
  );
}
