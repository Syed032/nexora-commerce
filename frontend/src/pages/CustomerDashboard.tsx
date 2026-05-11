import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Order, Product } from "../api/types";
import { api } from "../api/client";
import Banner from "../components/Banner";
import Header from "../components/Header";
import OrdersTable from "../components/OrdersTable";
import ProductCard from "../components/ProductCard";
import Sidebar from "../components/Sidebar";
import { useToast } from "../components/ToastContext";
import { useAuth } from "../features/auth/AuthContext";
import { useCart } from "../features/cart/CartContext";

type DashboardState = {
  orders: Order[];
  products: Product[];
  wishlist: Product[];
};

const DASHBOARD_API_PAGE_SIZE = 24;
const INITIAL_VISIBLE_PRODUCTS = 12;
const LOAD_MORE_STEP = 12;
const headerCategories = ["All", "Men", "Women", "Shoes", "Electronics", "Kitchen", "Beauty", "Watches", "Bags", "Sports"];
const menTerms = ["mens", "men s", "male", "polo", "blazer", "cargo", "jogger", "shirt", "hoodie", "trouser"];
const womenTerms = ["womens", "women s", "female", "dress", "gown", "skirt", "heel", "handbag", "jewellery", "jewelry"];
const shoeTerms = ["shoe", "shoes", "sneaker", "boot", "loafer", "sandal", "heel"];
const beautyTerms = ["beauty", "fragrance", "perfume", "skincare", "skin care", "makeup", "cosmetic", "serum", "cream", "lip"];
const watchTerms = ["watch", "watches"];
const bagTerms = ["bag", "bags", "backpack", "handbag", "purse", "tote", "crossbody"];
const sportsTerms = ["sport", "sports", "fitness", "training", "gym", "exercise", "yoga", "running"];
const vehicleTerms = ["vehicle", "vehicles", "car", "cars", "motorcycle", "bike", "suv", "sedan", "truck"];

function normalizeValue(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizeProductText(product: Product) {
  return normalizeValue(`${product.category} ${product.name} ${product.description} ${product.brand}`);
}

function containsAny(value: string, terms: string[]) {
  return terms.some((term) => value.includes(term));
}

function matchesDashboardCategory(product: Product, category: string) {
  if (category === "All") {
    return true;
  }

  const normalizedCategory = normalizeValue(product.category);
  const haystack = normalizeProductText(product);
  const hasMenTerms = containsAny(haystack, menTerms);
  const hasWomenTerms = containsAny(haystack, womenTerms);
  const hasShoeTerms = containsAny(haystack, shoeTerms);
  const hasBeautyTerms = containsAny(haystack, beautyTerms);
  const hasWatchTerms = containsAny(haystack, watchTerms);
  const hasBagTerms = containsAny(haystack, bagTerms);
  const hasSportsTerms = containsAny(haystack, sportsTerms);
  const hasVehicleTerms = containsAny(haystack, vehicleTerms);

  switch (category) {
    case "Men":
      return (
        normalizedCategory === "mens" ||
        normalizedCategory.startsWith("mens ") ||
        normalizedCategory === "mens shirts" ||
        normalizedCategory === "mens watches" ||
        (normalizedCategory === "clothes" && hasMenTerms && !hasWomenTerms)
      );
    case "Women":
      return (
        normalizedCategory === "women" ||
        normalizedCategory.startsWith("womens ") ||
        normalizedCategory === "tops" ||
        (normalizedCategory === "clothes" && hasWomenTerms)
      );
    case "Shoes":
      return normalizedCategory === "shoes" || normalizedCategory.endsWith(" shoes") || hasShoeTerms;
    case "Electronics":
      return ["electronics", "smartphones", "laptops", "tablets"].includes(normalizedCategory);
    case "Kitchen":
      return ["kitchen", "groceries"].includes(normalizedCategory);
    case "Beauty":
      return ["beauty", "personal care", "fragrances", "skin care"].includes(normalizedCategory) || hasBeautyTerms;
    case "Watches":
      return normalizedCategory.endsWith(" watches") || (normalizedCategory === "accessories" && hasWatchTerms);
    case "Bags":
      return normalizedCategory.endsWith(" bags") || (normalizedCategory === "accessories" && hasBagTerms);
    case "Sports":
      return (
        ["sports", "sports accessories", "fitness"].includes(normalizedCategory) ||
        (hasSportsTerms && !hasVehicleTerms)
      );
    default:
      return false;
  }
}

async function getAllDashboardProducts() {
  const firstPage = await api.getProducts(
    new URLSearchParams({
      pageNumber: "1",
      pageSize: String(DASHBOARD_API_PAGE_SIZE),
      sortBy: "newest"
    })
  );

  if (firstPage.totalPages <= 1) {
    return firstPage.items;
  }

  const remainingPages = await Promise.all(
    Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
      api.getProducts(
        new URLSearchParams({
          pageNumber: String(index + 2),
          pageSize: String(DASHBOARD_API_PAGE_SIZE),
          sortBy: "newest"
        })
      )
    )
  );

  const products = [firstPage, ...remainingPages].flatMap((page) => page.items);
  return Array.from(new Map(products.map((product) => [product.id, product])).values());
}

export default function CustomerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { cart, addToCart } = useCart();
  const { showToast } = useToast();
  const [activeCategory, setActiveCategory] = useState("All");
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [data, setData] = useState<DashboardState>({
    orders: [],
    products: [],
    wishlist: []
  });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_PRODUCTS);

  useEffect(() => {
    let isMounted = true;

    setIsLoading(true);
    setError("");

    void Promise.all([getAllDashboardProducts(), api.getWishlist(), api.getOrders()])
      .then(([products, wishlist, orders]) => {
        if (!isMounted) {
          return;
        }

        setData({
          orders,
          products,
          wishlist
        });
      })
      .catch((err) => {
        if (!isMounted) {
          return;
        }

        setError(err instanceof Error ? err.message : "Unable to load the customer dashboard.");
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return data.products.filter((product) => {
      const categoryMatch = matchesDashboardCategory(product, activeCategory);

      const searchMatch =
        !normalizedSearch ||
        `${product.name} ${product.brand} ${product.category} ${product.description}`
          .toLowerCase()
          .includes(normalizedSearch);

      return categoryMatch && searchMatch;
    });
  }, [activeCategory, data.products, search]);
  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );
  const categoryCounts = useMemo(
    () =>
      headerCategories.reduce<Record<string, number>>((counts, category) => {
        counts[category] = data.products.filter((product) => matchesDashboardCategory(product, category)).length;
        return counts;
      }, {}),
    [data.products]
  );

  const recentOrders = data.orders.slice(0, 6);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_PRODUCTS);
  }, [activeCategory, search]);

  const handleToggleWishlist = async (product: Product) => {
    setBusyProductId(product.id);

    try {
      if (product.isWishlisted) {
        await api.removeFromWishlist(product.id);
      } else {
        await api.addToWishlist(product.id);
      }

      setData((current) => {
        const nextProducts = current.products.map((item) =>
          item.id === product.id ? { ...item, isWishlisted: !item.isWishlisted } : item
        );

        const nextWishlist = product.isWishlisted
          ? current.wishlist.filter((item) => item.id !== product.id)
          : [...current.wishlist, { ...product, isWishlisted: true }];

        return {
          ...current,
          products: nextProducts,
          wishlist: nextWishlist
        };
      });

      showToast({
        title: product.isWishlisted ? "Removed from wishlist" : "Added to wishlist",
        message: `${product.name} ${product.isWishlisted ? "was removed from" : "is now saved in"} your wishlist.`,
        tone: "success"
      });
    } catch (err) {
      showToast({
        title: "Wishlist update failed",
        message: err instanceof Error ? err.message : "Unable to update wishlist.",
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
        message: `${product.name} is ready in your cart.`,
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

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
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
            activeCategory={activeCategory}
            categories={headerCategories}
            onCategoryChange={setActiveCategory}
            onMenuClick={() => setIsSidebarOpen(true)}
            onSearchChange={setSearch}
            search={search}
            userName={user?.fullName ?? "Customer"}
          />

          <Banner />

          <section className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)]" id="products">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Products for you</h2>
                <p className="text-xs text-slate-500">
                  {activeCategory === "All"
                    ? `Browse the full active catalog with ${data.products.length} products ready to shop.`
                    : `${categoryCounts[activeCategory] ?? 0} picks in ${activeCategory}, curated from your full catalog.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <div className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700">
                  Active catalog: {data.products.length}
                </div>
                <div className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  Matches: {filteredProducts.length}
                </div>
              </div>
            </div>

            {error ? <p className="mb-4 text-sm text-rose-600">{error}</p> : null}

            {!isLoading && filteredProducts.length > 0 ? (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-sm text-slate-600">
                  Showing <span className="font-semibold text-slate-900">{visibleProducts.length}</span> of{" "}
                  <span className="font-semibold text-slate-900">{filteredProducts.length}</span> matching products.
                </p>
                {activeCategory !== "All" ? (
                  <button
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                    onClick={() => setActiveCategory("All")}
                    type="button"
                  >
                    View all departments
                  </button>
                ) : null}
              </div>
            ) : null}

            {isLoading ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    className="h-[320px] animate-pulse rounded-[24px] border border-slate-200 bg-slate-100"
                    key={`customer-dashboard-skeleton-${index}`}
                  />
                ))}
              </div>
            ) : filteredProducts.length > 0 ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {visibleProducts.map((product) => (
                    <ProductCard
                      isBusy={busyProductId === product.id}
                      key={product.id}
                      onAddToCart={handleAddToCart}
                      onToggleWishlist={handleToggleWishlist}
                      product={product}
                    />
                  ))}
                </div>

                {visibleProducts.length < filteredProducts.length ? (
                  <div className="mt-5 flex justify-center">
                    <button
                      className="rounded-2xl border border-orange-200 bg-orange-50 px-5 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-100"
                      onClick={() => setVisibleCount((current) => current + LOAD_MORE_STEP)}
                      type="button"
                    >
                      Load 12 more products
                    </button>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
                <p className="text-sm font-medium text-slate-700">No products matched this search right now.</p>
                <p className="mt-1 text-xs text-slate-500">
                  {search.trim()
                    ? "Try clearing your search or switching to another category."
                    : "Try another category or check whether those products are active in the catalog."}
                </p>
              </div>
            )}
          </section>

          <OrdersTable orders={recentOrders} />
        </main>
      </div>
    </div>
  );
}
