import { ShieldCheck, Trash2, Wand2 } from "lucide-react";
import { Dispatch, SetStateAction, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Sidebar from "../components/Sidebar";
import { useToast } from "../components/ToastContext";
import { useAuth } from "../features/auth/AuthContext";
import { useCart } from "../features/cart/CartContext";

const THEME_KEY = "secure-ordering-theme";

type ThemePreference = "light" | "dark" | "system";

function resolveTheme(preference: ThemePreference) {
  if (preference === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  return preference;
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const { showToast } = useToast();
  const [country, setCountry] = useState("India");
  const [currency, setCurrency] = useState("INR");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [language, setLanguage] = useState("English");
  const [search, setSearch] = useState("");
  const [themePreference, setThemePreference] = useState<ThemePreference>("light");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  useEffect(() => {
    const storedTheme = localStorage.getItem(THEME_KEY) as ThemePreference | null;
    if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") {
      setThemePreference(storedTheme);
    }
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      const resolved = resolveTheme(themePreference);
      document.documentElement.dataset.theme = resolved;
      localStorage.setItem(THEME_KEY, themePreference);
    };

    applyTheme();

    if (themePreference !== "system") {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      document.documentElement.dataset.theme = mediaQuery.matches ? "dark" : "light";
    };

    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, [themePreference]);

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const handleThemeChange = (value: ThemePreference) => {
    setThemePreference(value);
    showToast({
      title: "Theme updated",
      message: `Appearance switched to ${value} mode.`,
      tone: "success"
    });
  };

  const handlePreferenceToggle = (
    label: string,
    updater: Dispatch<SetStateAction<boolean>>
  ) => {
    updater((current) => {
      const next = !current;
      showToast({
        title: `${label} updated`,
        message: `${label} has been ${next ? "enabled" : "disabled"}.`,
        tone: "success"
      });
      return next;
    });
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
                <h1 className="text-xl font-semibold tracking-[-0.04em] text-slate-900">Settings</h1>
                <p className="mt-1 text-sm text-slate-500">Manage your preferences and app experience</p>
              </div>
            </div>
          </section>

          <section className="grid gap-3 xl:grid-cols-2">
            <article className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] sm:p-5">
              <div className="grid gap-4">
                <div>
                  <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Appearance</h2>
                  <p className="mt-1 text-xs text-slate-500">Choose how Secure Ordering looks on your device</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {(["light", "dark", "system"] as ThemePreference[]).map((option) => (
                    <button
                      className={`grid gap-1 rounded-2xl border px-4 py-4 text-left transition ${
                        themePreference === option
                          ? "border-orange-200 bg-orange-50"
                          : "border-slate-200 bg-white hover:border-orange-200 hover:bg-orange-50/60"
                      }`}
                      key={option}
                      onClick={() => handleThemeChange(option)}
                      type="button"
                    >
                      <span className="text-sm font-semibold capitalize text-slate-900">{option}</span>
                      <span className="text-xs text-slate-500">
                        {option === "system" ? "Match your device theme" : `Use ${option} appearance`}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </article>

            <article className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] sm:p-5">
              <div className="grid gap-4">
                <div>
                  <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Security</h2>
                  <p className="mt-1 text-xs text-slate-500">Strengthen access to your account</p>
                </div>

                <div className="grid gap-3">
                  <button
                    className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                    onClick={() =>
                      showToast({
                        title: "Change password",
                        message: "Password change flow can be connected here next.",
                        tone: "info"
                      })
                    }
                    type="button"
                  >
                    Change Password
                  </button>
                  <button
                    className="inline-flex h-10 items-center justify-center rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                    onClick={() =>
                      showToast({
                        title: "Logged out everywhere",
                        message: "Other active sessions were signed out.",
                        tone: "success"
                      })
                    }
                    type="button"
                  >
                    Logout All Devices
                  </button>
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-2xl bg-orange-50 text-orange-600">
                        <ShieldCheck className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Two Factor Auth</p>
                        <p className="text-xs text-slate-500">Add an extra layer of protection</p>
                      </div>
                    </div>
                    <button
                      className={`relative h-7 w-12 rounded-full transition ${
                        twoFactorEnabled ? "bg-orange-500" : "bg-slate-300"
                      }`}
                      onClick={() => handlePreferenceToggle("Two Factor Auth", setTwoFactorEnabled)}
                      type="button"
                    >
                      <span
                        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${
                          twoFactorEnabled ? "left-6" : "left-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </article>

            <article className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] sm:p-5">
              <div className="grid gap-4">
                <div>
                  <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Region</h2>
                  <p className="mt-1 text-xs text-slate-500">Set your language and marketplace defaults</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                    Language
                    <select
                      className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                      onChange={(event) => setLanguage(event.target.value)}
                      value={language}
                    >
                      <option>English</option>
                      <option>Hindi</option>
                      <option>Urdu</option>
                    </select>
                  </label>
                  <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                    Currency
                    <select
                      className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                      onChange={(event) => setCurrency(event.target.value)}
                      value={currency}
                    >
                      <option>INR</option>
                      <option>USD</option>
                      <option>AED</option>
                    </select>
                  </label>
                  <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                    Country
                    <select
                      className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                      onChange={(event) => setCountry(event.target.value)}
                      value={country}
                    >
                      <option>India</option>
                      <option>United States</option>
                      <option>United Arab Emirates</option>
                    </select>
                  </label>
                </div>
              </div>
            </article>

            <article className="rounded-[24px] border border-rose-200 bg-white p-4 shadow-[0_14px_30px_rgba(15,23,42,0.05)] sm:p-5 xl:col-span-2">
              <div className="grid gap-4">
                <div>
                  <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Danger Zone</h2>
                  <p className="mt-1 text-xs text-slate-500">Sensitive actions for cache and account cleanup</p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                    onClick={() =>
                      showToast({
                        title: "Cache cleared",
                        message: "Cached preferences were refreshed successfully.",
                        tone: "success"
                      })
                    }
                    type="button"
                  >
                    <Wand2 className="h-4 w-4" />
                    Clear Cache
                  </button>
                  <button
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-2xl border border-rose-200 px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
                    onClick={() =>
                      showToast({
                        title: "Delete account",
                        message: "Connect your delete-account flow here when backend is ready.",
                        tone: "info"
                      })
                    }
                    type="button"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Account
                  </button>
                </div>
              </div>
            </article>
          </section>
        </main>
      </div>
    </div>
  );
}
