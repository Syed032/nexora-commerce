import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { api } from "../api/client";
import type { Address } from "../api/types";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import { useToast } from "../components/ToastContext";
import { useAuth } from "../features/auth/AuthContext";
import { useCart } from "../features/cart/CartContext";

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 420'%3E%3Crect width='640' height='420' fill='%23fff7ed'/%3E%3Crect x='68' y='68' width='504' height='284' rx='28' fill='%23ffffff' stroke='%23fed7aa' stroke-width='8'/%3E%3Ccircle cx='240' cy='184' r='42' fill='%23fdba74'/%3E%3Cpath d='M138 304c42-62 90-92 146-92 62 0 114 30 154 92' fill='none' stroke='%23f97316' stroke-width='22' stroke-linecap='round'/%3E%3Ctext x='320' y='374' text-anchor='middle' font-family='Arial, sans-serif' font-size='28' fill='%239a3412'%3ESecure Ordering%3C/text%3E%3C/svg%3E";

export default function CartPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { cart, clearLocalCart, refreshCart, removeCartItem, updateCartItem } = useCart();
  const { showToast } = useToast();
  const [address, setAddress] = useState("221 Market Street, Hyderabad");
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [error, setError] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [isProcessingItemId, setIsProcessingItemId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [search, setSearch] = useState("");
  const [selectedAddressId, setSelectedAddressId] = useState("");

  useEffect(() => {
    refreshCart().catch(() => undefined);

    api.getAddresses()
      .then((response) => {
        setAddresses(response);
        const defaultAddress = response.find((item) => item.isDefault) ?? response[0];

        if (defaultAddress) {
          setSelectedAddressId(defaultAddress.id);
          setAddress(defaultAddress.formattedAddress);
        }
      })
      .catch(() => undefined);

    setIsLoadingOrders(false);
  }, [refreshCart]);

  const deliveryFee: number = 0;
  const subtotal = cart.grandTotal;
  const totalAmount = subtotal + deliveryFee;

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const handleCheckout = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsCheckingOut(true);

    try {
      const order = await api.checkout(
        selectedAddressId ? "" : address,
        paymentMethod,
        selectedAddressId || undefined
      );

      clearLocalCart();
      setMessage(`Order ${order.orderNumber} placed successfully.`);
      showToast({
        title: "Order placed",
        message: `${order.orderNumber} has been created successfully.`,
        tone: "success"
      });
      navigate("/orders", { replace: true });
    } catch (err) {
      const nextError = err instanceof Error ? err.message : "Checkout failed.";
      if (nextError.toLowerCase().includes("cart is empty")) {
        await refreshCart().catch(() => undefined);
      }
      setError(nextError);
      showToast({
        title: "Checkout failed",
        message: nextError,
        tone: "error"
      });
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleQuantityChange = async (cartItemId: string, nextQuantity: number) => {
    if (nextQuantity < 1) {
      return;
    }

    setIsProcessingItemId(cartItemId);

    try {
      await updateCartItem(cartItemId, nextQuantity);
    } catch (err) {
      const nextError = err instanceof Error ? err.message : "Unable to update quantity.";
      if (nextError.toLowerCase().includes("cart item not found")) {
        await refreshCart().catch(() => undefined);
      }
      showToast({
        title: "Cart update failed",
        message: nextError,
        tone: "error"
      });
    } finally {
      setIsProcessingItemId(null);
    }
  };

  const handleRemove = async (cartItemId: string) => {
    setIsProcessingItemId(cartItemId);

    try {
      await removeCartItem(cartItemId);
      showToast({
        title: "Removed from cart",
        message: "Item removed successfully.",
        tone: "success"
      });
    } catch (err) {
      const nextError = err instanceof Error ? err.message : "Unable to remove this item.";
      if (nextError.toLowerCase().includes("cart item not found")) {
        await refreshCart().catch(() => undefined);
      }
      showToast({
        title: "Remove failed",
        message: nextError,
        tone: "error"
      });
    } finally {
      setIsProcessingItemId(null);
    }
  };

  const handleSaveForLater = async (productId: string, itemId: string, name: string) => {
    setIsProcessingItemId(itemId);

    try {
      await api.addToWishlist(productId);
      await removeCartItem(itemId);
      showToast({
        title: "Saved for later",
        message: `${name} was moved to your wishlist.`,
        tone: "success"
      });
    } catch (err) {
      const nextError = err instanceof Error ? err.message : "Unable to save this item for later.";
      if (nextError.toLowerCase().includes("cart item not found")) {
        await refreshCart().catch(() => undefined);
      }
      showToast({
        title: "Save failed",
        message: nextError,
        tone: "error"
      });
    } finally {
      setIsProcessingItemId(null);
    }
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
                <h1 className="text-xl font-semibold tracking-[-0.04em] text-slate-900">My Cart</h1>
                <p className="mt-1 text-sm text-slate-500">Review items and proceed to checkout</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  Items: {cart.totalItems}
                </span>
                <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
                  Total: Rs. {totalAmount.toFixed(0)}
                </span>
              </div>
            </div>
          </section>

          {cart.items.length === 0 ? (
            <section className="grid min-h-[420px] place-items-center rounded-[24px] border border-slate-200 bg-white px-6 py-12 text-center shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
              <div className="grid max-w-[320px] justify-items-center gap-4">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-orange-50 text-orange-600">
                  <ShoppingCart className="h-6 w-6" />
                </div>
                <div className="grid gap-1.5">
                  <h2 className="text-lg font-semibold tracking-[-0.03em] text-slate-900">Your cart is empty</h2>
                  <p className="text-sm leading-6 text-slate-500">Add products to continue shopping.</p>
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
            <section className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="grid gap-3">
                {cart.items.map((item) => (
                  <article
                    className="rounded-[22px] border border-slate-200 bg-white p-3.5 shadow-[0_12px_26px_rgba(15,23,42,0.05)] transition hover:border-orange-200 sm:p-4"
                    key={item.id}
                  >
                    <div className="grid gap-3 lg:grid-cols-[84px_minmax(0,1fr)_172px] lg:items-center">
                      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
                        <img
                          alt={item.name}
                          className="h-[84px] w-full object-cover lg:w-[84px]"
                          onError={(event) => {
                            event.currentTarget.src = FALLBACK_IMAGE;
                          }}
                          src={item.imageUrl}
                        />
                      </div>

                      <div className="grid gap-2.5">
                        <div className="grid gap-1">
                          <h2 className="text-sm font-semibold leading-5 text-slate-900">{item.name}</h2>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span>Brand: Secure Ordering</span>
                            <span>Unit Price: Rs. {item.unitPrice.toFixed(0)}</span>
                            <span className="font-medium text-emerald-600">In stock</span>
                          </div>
                        </div>

                        <div className="flex flex-nowrap items-center gap-2">
                          <div className="inline-flex h-8.5 shrink-0 items-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-1.5">
                            <button
                              className="grid h-6.5 w-6.5 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-orange-200 hover:text-orange-600 disabled:opacity-50"
                              disabled={isProcessingItemId === item.id || item.quantity <= 1}
                              onClick={() => void handleQuantityChange(item.id, item.quantity - 1)}
                              type="button"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[22px] text-center text-sm font-semibold text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              className="grid h-6.5 w-6.5 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-orange-200 hover:text-orange-600 disabled:opacity-50"
                              disabled={isProcessingItemId === item.id}
                              onClick={() => void handleQuantityChange(item.id, item.quantity + 1)}
                              type="button"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            className="inline-flex h-8.5 min-w-[108px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-2.5 text-[10.5px] font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700 disabled:opacity-60"
                            disabled={isProcessingItemId === item.id}
                            onClick={() => void handleSaveForLater(item.productId, item.id, item.name)}
                            type="button"
                          >
                            <Heart className="h-3.5 w-3.5" />
                            Save for later
                          </button>

                          <button
                            className="inline-flex h-8.5 min-w-[84px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-white px-2.5 text-[10.5px] font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                            disabled={isProcessingItemId === item.id}
                            onClick={() => void handleRemove(item.id)}
                            type="button"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="grid rounded-2xl lg:self-center lg:justify-items-center">
                        <div className="grid min-w-[152px] justify-items-center gap-1 rounded-[20px] border border-slate-100 bg-slate-50 px-4 py-3.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                            Total
                          </span>
                          <strong className="text-[1.05rem] font-semibold tracking-[-0.03em] text-slate-900">
                            Rs. {item.lineTotal.toFixed(0)}
                          </strong>
                          <span className="text-[11px] text-slate-500">
                            {item.quantity} x Rs. {item.unitPrice.toFixed(0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <form className="h-fit rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] xl:sticky xl:top-[92px] sm:p-5" onSubmit={handleCheckout}>
                <div className="grid gap-4">
                  <div>
                    <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Order Summary</h2>
                    <p className="mt-1 text-xs text-slate-500">Review totals and complete checkout</p>
                  </div>

                  {addresses.length > 0 ? (
                    <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                      Saved Address
                      <select
                        className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                        onChange={(event) => {
                          const value = event.target.value;
                          setSelectedAddressId(value);

                          if (value) {
                            const selectedAddress = addresses.find((item) => item.id === value);
                            if (selectedAddress) {
                              setAddress(selectedAddress.formattedAddress);
                            }
                          }
                        }}
                        value={selectedAddressId}
                      >
                        <option value="">Use manual address</option>
                        {addresses.map((savedAddress) => (
                          <option key={savedAddress.id} value={savedAddress.id}>
                            {savedAddress.label} {savedAddress.isDefault ? "(Default)" : ""}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}

                  <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                    Shipping Address
                    <textarea
                      className="min-h-[92px] rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                      disabled={Boolean(selectedAddressId)}
                      onChange={(event) => setAddress(event.target.value)}
                      rows={4}
                      value={address}
                    />
                  </label>

                  <Link className="text-xs font-semibold text-orange-600 transition hover:text-orange-700" to="/profile">
                    Manage saved addresses
                  </Link>

                  <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                    Payment Method
                    <select
                      className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                      onChange={(event) => setPaymentMethod(event.target.value)}
                      value={paymentMethod}
                    >
                      <option>Cash on Delivery</option>
                      <option>UPI</option>
                      <option>Credit Card</option>
                    </select>
                  </label>

                  <div className="grid gap-2 rounded-2xl bg-slate-50 p-3.5 text-sm">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span>Rs. {subtotal.toFixed(0)}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Delivery Fee</span>
                      <span>{deliveryFee === 0 ? "Free" : `Rs. ${deliveryFee.toFixed(0)}`}</span>
                    </div>
                    <div className="my-1 h-px bg-slate-200" />
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>Total Amount</span>
                      <span>Rs. {totalAmount.toFixed(0)}</span>
                    </div>
                  </div>

                  {message ? <p className="text-xs font-medium text-emerald-700">{message}</p> : null}
                  {error ? <p className="text-xs font-medium text-rose-700">{error}</p> : null}

                  <button
                    className="inline-flex h-10 items-center justify-center rounded-2xl bg-orange-500 px-4 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                    disabled={cart.items.length === 0 || isCheckingOut || isLoadingOrders}
                    type="submit"
                  >
                    {isCheckingOut ? "Placing Order..." : "Proceed to Checkout"}
                  </button>

                  <Link
                    className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                    to="/shop"
                  >
                    Continue Shopping
                  </Link>
                </div>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
