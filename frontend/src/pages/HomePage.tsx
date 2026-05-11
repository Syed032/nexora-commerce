import { ShieldCheck, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import heroImage from "../assets/Zoho-inventory.png";
import AppButton from "../components/ui/AppButton";

export default function HomePage() {
  return (
    <section className="min-h-screen bg-[linear-gradient(180deg,#fffaf5_0%,#fff7ed_100%)] px-3 py-2 text-[#111827] lg:h-screen lg:overflow-hidden sm:px-4 lg:px-5">
      <div className="mx-auto flex min-h-[calc(100vh-1rem)] w-full max-w-[1280px] flex-col rounded-[24px] border border-[#fed7aa] bg-white/80 shadow-[0_18px_44px_rgba(249,115,22,0.06)] backdrop-blur lg:h-[calc(100vh-1rem)]">
        <header className="flex items-center justify-between px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-2xl bg-[linear-gradient(135deg,#f97316,#fb923c)] text-white shadow-[0_10px_20px_rgba(249,115,22,0.18)]">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#9a3412]">Secure Ordering</p>
              <p className="text-[13px] font-semibold text-[#111827]">Commerce OS</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/login">
              <AppButton className="h-9 px-3.5 text-xs sm:text-sm" variant="ghost">
                Sign In
              </AppButton>
            </Link>
            <Link to="/register">
              <AppButton className="h-9 px-3.5 text-xs sm:text-sm">Sign Up</AppButton>
            </Link>
          </div>
        </header>

        <div className="grid flex-1 items-center gap-4 px-4 pb-4 pt-2 sm:px-5 lg:grid-cols-[0.94fr_1.06fr] lg:gap-3 lg:pb-3 lg:pt-1">
          <div className="grid max-w-[520px] gap-4 self-center justify-self-center lg:justify-self-end">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#fed7aa] bg-[#fff7ed] px-3 py-1 text-[11px] font-medium text-[#c2410c] sm:text-xs">
              <ShieldCheck className="h-3.5 w-3.5" />
              Inventory, checkout, and admin controls in one platform
            </div>

            <div className="grid gap-2.5">
              <h1 className="max-w-[560px] text-4xl font-black leading-[0.92] tracking-[-0.06em] text-[#111827] sm:text-[2.8rem] lg:text-[3.1rem]">
                <>
                  Manage inventory
                  <br />
                  and fulfill orders -
                  <br />
                  <span className="text-[#f97316]">the right way</span>
                </>
              </h1>
              <p className="max-w-[500px] text-sm leading-6 text-[#6b7280] sm:text-base sm:leading-7">
                Successful business relies on successful inventory management. Automate your inventory operations and
                sell more with less effort.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Link to="/register">
                <AppButton className="h-9 px-4 text-xs sm:text-sm">SIGN UP - IT&apos;S FREE</AppButton>
              </Link>
              <Link to="/login">
                <AppButton className="h-9 px-4 text-xs sm:text-sm" variant="secondary">
                  EXPLORE DEMO ACCOUNT
                </AppButton>
              </Link>
            </div>
          </div>

          <div className="relative mx-auto flex h-full min-h-[280px] w-full max-w-[500px] items-center justify-center lg:justify-center">
            <div className="absolute inset-0 rounded-[28px] bg-[radial-gradient(circle_at_top_right,rgba(249,115,22,0.12),transparent_40%),radial-gradient(circle_at_bottom_left,rgba(251,191,36,0.08),transparent_35%)]" />
            <div className="relative h-full w-full max-w-[450px]">
              <div className="absolute inset-x-4 bottom-4 top-4 overflow-hidden rounded-[26px] border border-[#fed7aa] bg-[linear-gradient(180deg,#fffaf5_0%,#fff1e6_100%)] shadow-[0_18px_34px_rgba(249,115,22,0.1)]">
                <div className="grid h-full place-items-center p-3">
                  <img
                    alt="Secure Ordering platform preview"
                    className="max-h-full w-full object-contain"
                    src={heroImage}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
