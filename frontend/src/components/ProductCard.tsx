import { Heart, Star } from "lucide-react";
import { Link } from "react-router-dom";
import type { Product } from "../api/types";

type ProductCardProps = {
  isBusy?: boolean;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  product: Product;
};

export default function ProductCard({
  isBusy = false,
  onAddToCart,
  onToggleWishlist,
  product
}: ProductCardProps) {
  const originalPrice = product.price * 1.2;
  const discountPercent = Math.round(((originalPrice - product.price) / originalPrice) * 100);

  return (
    <article className="group overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_14px_30px_rgba(15,23,42,0.05)] transition hover:-translate-y-1 hover:shadow-[0_18px_34px_rgba(15,23,42,0.08)]">
      <div className="relative border-b border-slate-100 bg-slate-50">
        <img
          alt={product.name}
          className="h-44 w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          src={product.imageUrl}
        />
        <button
          className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border bg-white/95 shadow-sm transition ${
            product.isWishlisted ? "border-orange-200 text-orange-600" : "border-slate-200 text-slate-500 hover:text-orange-600"
          }`}
          onClick={() => onToggleWishlist(product)}
          type="button"
        >
          <Heart className={`h-4 w-4 ${product.isWishlisted ? "fill-current" : ""}`} />
        </button>
        <span className="absolute left-3 top-3 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          {discountPercent}% off
        </span>
      </div>

      <div className="grid gap-3 p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
          <span className="truncate uppercase tracking-[0.16em]">{product.category.replace("-", " ")}</span>
          <span
            className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
              product.stockQuantity > 0 ? "bg-orange-50 text-orange-700" : "bg-rose-50 text-rose-700"
            }`}
          >
            {product.stockQuantity > 0 ? `${product.stockQuantity} left` : "Out of stock"}
          </span>
        </div>

        <div className="grid gap-1.5">
          <h3 className="line-clamp-2 text-sm font-semibold leading-5 text-slate-900">{product.name}</h3>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-1 font-semibold text-orange-700">
              <Star className="h-3 w-3 fill-current" />
              {product.rating.toFixed(1)}
            </span>
            <span>{product.reviewCount} reviews</span>
          </div>
        </div>

        <div className="flex items-end gap-2">
          <strong className="text-lg font-bold tracking-[-0.04em] text-slate-900">Rs. {product.price.toFixed(0)}</strong>
          <span className="pb-0.5 text-xs text-slate-400 line-through">Rs. {originalPrice.toFixed(0)}</span>
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Link
            className="inline-flex h-9 items-center justify-center rounded-2xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
            to={`/products/${product.id}`}
          >
            View
          </Link>
          <button
            className="inline-flex h-9 items-center justify-center rounded-2xl bg-orange-500 px-3.5 text-xs font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300"
            disabled={isBusy || product.stockQuantity <= 0}
            onClick={() => onAddToCart(product)}
            type="button"
          >
            {isBusy ? "Adding..." : "Add to Cart"}
          </button>
        </div>
      </div>
    </article>
  );
}
