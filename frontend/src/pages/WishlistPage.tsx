import { Heart, ShoppingCart, Star, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Product } from "../api/types";
import { api } from "../api/client";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import { useToast } from "../components/ToastContext";
import { useAuth } from "../features/auth/AuthContext";
import { useCart } from "../features/cart/CartContext";

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 420'%3E%3Crect width='640' height='420' fill='%23fff7ed'/%3E%3Crect x='68' y='68' width='504' height='284' rx='28' fill='%23ffffff' stroke='%23fed7aa' stroke-width='8'/%3E%3Ccircle cx='240' cy='184' r='42' fill='%23fdba74'/%3E%3Cpath d='M138 304c42-62 90-92 146-92 62 0 114 30 154 92' fill='none' stroke='%23f97316' stroke-width='22' stroke-linecap='round'/%3E%3Ctext x='320' y='374' text-anchor='middle' font-family='Arial, sans-serif' font-size='28' fill='%239a3412'%3ESecure Ordering%3C/text%3E%3C/svg%3E";

export default function WishlistPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { cart, addToCart } = useCart();
  const { showToast } = useToast();
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [busyProductId, setBusyProductId] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setError("");

    api.getWishlist()
      .then((wishlist) => {
        setProducts(wishlist);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Unable to load wishlist."))
      .finally(() => setIsLoading(false));
  }, []);

  const filteredProducts = useMemo(() => {
    const normalized = search.trim().toLowerCase();

    if (!normalized) {
      return products;
    }

    return products.filter((product) =>
      `${product.name} ${product.brand} ${product.category} ${product.description}`
        .toLowerCase()
        .includes(normalized)
    );
  }, [products, search]);

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const handleRemove = async (product: Product) => {
    setBusyProductId(product.id);

    try {
      await api.removeFromWishlist(product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      showToast({
        title: "Removed from wishlist",
        message: `${product.name} has been removed from your saved items.`,
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Wishlist update failed",
        message: err instanceof Error ? err.message : "Unable to remove wishlist item.",
        tone: "error"
      });
    } finally {
      setBusyProductId(null);
    }
  };

  const handleAddToCart = async (product: Product) => {
    setBusyProductId(product.id);

    try {
      await addToCart(product.id);
      showToast({
        title: "Added to cart",
        message: `${product.name} is now ready in your cart.`,
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Cart update failed",
        message: err instanceof Error ? err.message : "Unable to add this product right now.",
        tone: "error"
      });
    } finally {
      setBusyProductId(null);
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
                <h1 className="text-xl font-semibold tracking-[-0.04em] text-slate-900">My Wishlist</h1>
                <p className="mt-1 text-sm text-slate-500">Saved products for later purchase</p>
              </div>
              <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
                {filteredProducts.length} {filteredProducts.length === 1 ? "Item" : "Items"}
              </span>
            </div>
          </section>

          {error ? (
            <section className="rounded-[24px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </section>
          ) : null}

          {isLoading ? (
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  className="h-[310px] animate-pulse rounded-[24px] border border-slate-200 bg-white"
                  key={`wishlist-skeleton-${index}`}
                />
              ))}
            </section>
          ) : filteredProducts.length === 0 ? (
            <section className="grid min-h-[420px] place-items-center rounded-[24px] border border-slate-200 bg-white px-6 py-12 text-center shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
              <div className="grid max-w-[320px] justify-items-center gap-4">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-orange-50 text-orange-600">
                  <Heart className="h-6 w-6 fill-current" />
                </div>
                <div className="grid gap-1.5">
                  <h2 className="text-lg font-semibold tracking-[-0.03em] text-slate-900">Your wishlist is empty</h2>
                  <p className="text-sm leading-6 text-slate-500">Save items you like and buy later.</p>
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
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const originalPrice = product.price * 1.18;
                const discountPercent = Math.round(((originalPrice - product.price) / originalPrice) * 100);

                return (
                  <article
                    className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_14px_30px_rgba(15,23,42,0.05)] transition hover:-translate-y-1 hover:shadow-[0_18px_34px_rgba(15,23,42,0.08)]"
                    key={product.id}
                  >
                    <div className="relative border-b border-slate-100 bg-slate-50">
                      <img
                        alt={product.name}
                        className="h-48 w-full object-cover"
                        onError={() =>
                          setBrokenImages((current) => ({
                            ...current,
                            [product.id]: true
                          }))
                        }
                        src={brokenImages[product.id] ? FALLBACK_IMAGE : product.imageUrl}
                      />
                      <button
                        className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border border-orange-200 bg-white text-orange-600 shadow-sm"
                        type="button"
                      >
                        <Heart className="h-4 w-4 fill-current" />
                      </button>
                    </div>

                    <div className="grid gap-3 p-4">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
                        <span className="truncate uppercase tracking-[0.16em]">{product.brand}</span>
                        <span
                          className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                            product.stockQuantity > 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {product.stockQuantity > 0 ? "In stock" : "Out of stock"}
                        </span>
                      </div>

                      <div className="grid gap-1.5">
                        <Link
                          className="line-clamp-2 text-sm font-semibold leading-5 text-slate-900 transition hover:text-orange-600"
                          to={`/products/${product.id}`}
                        >
                          {product.name}
                        </Link>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-1 font-semibold text-orange-700">
                            <Star className="h-3 w-3 fill-current" />
                            {product.rating.toFixed(1)}
                          </span>
                          <span>{discountPercent}% off</span>
                        </div>
                      </div>

                      <div className="flex items-end gap-2">
                        <strong className="text-lg font-bold tracking-[-0.04em] text-slate-900">Rs. {product.price.toFixed(0)}</strong>
                        <span className="pb-0.5 text-xs text-slate-400 line-through">Rs. {originalPrice.toFixed(0)}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-2xl bg-orange-500 px-3 text-xs font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
                          disabled={busyProductId === product.id || product.stockQuantity <= 0}
                          onClick={() => void handleAddToCart(product)}
                          type="button"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          {busyProductId === product.id ? "Adding..." : "Add to Cart"}
                        </button>
                        <button
                          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                          disabled={busyProductId === product.id}
                          onClick={() => void handleRemove(product)}
                          type="button"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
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
