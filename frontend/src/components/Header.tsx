import { Menu, Search } from "lucide-react";
import type { ChangeEvent } from "react";

type HeaderProps = {
  activeCategory?: string;
  categories?: string[];
  hideSearch?: boolean;
  onCategoryChange?: (value: string) => void;
  onMenuClick: () => void;
  onSearchChange?: (value: string) => void;
  search?: string;
  userName: string;
};

export default function Header({
  activeCategory,
  categories = [],
  hideSearch = false,
  onCategoryChange,
  onMenuClick,
  onSearchChange,
  search = "",
  userName
}: HeaderProps) {
  return (
    <header className="sticky top-3 z-20 grid gap-3 rounded-[24px] border border-slate-200 bg-white/95 px-3 py-3 shadow-[0_14px_30px_rgba(15,23,42,0.05)] backdrop-blur sm:px-4">
      <div className="flex items-center gap-3">
        <button
          className="grid h-10 w-10 place-items-center rounded-2xl border border-slate-200 text-slate-600 md:hidden"
          onClick={onMenuClick}
          type="button"
        >
          <Menu className="h-4 w-4" />
        </button>

        {!hideSearch ? (
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="h-10 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
              onChange={(event: ChangeEvent<HTMLInputElement>) => onSearchChange?.(event.target.value)}
              placeholder="Search for products, brands, categories..."
              value={search}
            />
          </div>
        ) : (
          <div className="flex-1" />
        )}

        <div className="hidden items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-2.5 py-2 sm:flex">
          <div className="grid h-8 w-8 place-items-center rounded-2xl bg-slate-900 text-xs font-semibold text-white">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{userName}</p>
            <p className="text-[11px] text-slate-500">Customer</p>
          </div>
        </div>
      </div>

      {categories.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((category) => (
            <button
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                activeCategory === category
                  ? "bg-orange-500 text-white shadow-[0_10px_20px_rgba(249,115,22,0.18)]"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
              }`}
              key={category}
              onClick={() => onCategoryChange?.(category)}
              type="button"
            >
              {category}
            </button>
          ))}
        </div>
      ) : null}
    </header>
  );
}
