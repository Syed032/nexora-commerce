import { ArrowRight, BadgePercent, Truck } from "lucide-react";
import { Link } from "react-router-dom";

export default function Banner() {
  return (
    <section className="overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#111827_0%,#1f2937_48%,#f97316_160%)] px-5 py-5 text-white shadow-[0_18px_38px_rgba(15,23,42,0.12)] sm:px-6">
      <div className="grid items-center gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="grid gap-3">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-100">
            <BadgePercent className="h-3.5 w-3.5" />
            Festival Drop
          </span>
          <div className="grid gap-2">
            <h2 className="max-w-[460px] text-2xl font-black leading-tight tracking-[-0.05em] sm:text-[2rem]">
              Big Sale up to 50% off on Nike, Adidas, Puma and new arrivals.
            </h2>
            <p className="max-w-[500px] text-sm leading-6 text-slate-200">
              Shop trending styles, beauty essentials, electronics and daily-use picks with free delivery on selected
              orders.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              className="inline-flex h-9 items-center justify-center rounded-2xl bg-white px-4 text-sm font-semibold text-slate-950 transition hover:bg-orange-50"
              to="/shop#products"
            >
              Shop Deals
            </Link>
            <Link
              className="inline-flex h-9 items-center justify-center gap-2 rounded-2xl border border-white/20 px-4 text-sm font-semibold text-white transition hover:bg-white/10"
              to="/wishlist"
            >
              Explore Wishlist
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-3xl bg-white/10 p-4 backdrop-blur">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-100">Offer Live</p>
            <strong className="mt-3 block text-3xl font-black tracking-[-0.05em]">50% OFF</strong>
            <span className="mt-1 block text-xs text-slate-200">Selected fashion and footwear lines</span>
          </div>
          <div className="rounded-3xl bg-white/10 p-4 backdrop-blur">
            <div className="flex items-center gap-2 text-orange-100">
              <Truck className="h-4 w-4" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">Delivery</span>
            </div>
            <strong className="mt-3 block text-2xl font-black tracking-[-0.05em]">Free Today</strong>
            <span className="mt-1 block text-xs text-slate-200">Fast dispatch on featured orders</span>
          </div>
        </div>
      </div>
    </section>
  );
}
