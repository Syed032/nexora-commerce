import { ChevronRight, Clock3, Database, LockKeyhole, MoonStar, MonitorCog, Palette, RotateCcw, ShieldCheck } from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { useToast } from "../components/ToastContext";
import { useAuth } from "../features/auth/AuthContext";

const ADMIN_SETTINGS_EVENT = "secure-ordering-admin-settings-changed";
const ADMIN_THEME_KEY = "secure-ordering-admin-theme";
const ADMIN_COMPACT_SIDEBAR_KEY = "secure-ordering-admin-compact-sidebar";
const ADMIN_TWO_FACTOR_KEY = "secure-ordering-admin-two-factor";
const ADMIN_SESSION_TIMEOUT_KEY = "secure-ordering-admin-session-timeout";
const ADMIN_CURRENCY_KEY = "secure-ordering-admin-currency";
const ADMIN_DATE_FORMAT_KEY = "secure-ordering-admin-date-format";

type AdminSettingsState = {
  compactSidebar: boolean;
  currency: "INR" | "USD" | "EUR";
  dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
  sessionTimeout: "15" | "30" | "60" | "never";
  theme: "light" | "dark";
  twoFactorEnabled: boolean;
};

type PasswordForm = {
  confirmPassword: string;
  currentPassword: string;
  newPassword: string;
};

const DEFAULT_SETTINGS: AdminSettingsState = {
  compactSidebar: false,
  currency: "INR",
  dateFormat: "DD/MM/YYYY",
  sessionTimeout: "30",
  theme: "light",
  twoFactorEnabled: false
};

function readBoolean(key: string, fallback: boolean) {
  const value = localStorage.getItem(key);
  if (value === null) {
    return fallback;
  }

  return value === "true";
}

function readSettings(): AdminSettingsState {
  const theme = localStorage.getItem(ADMIN_THEME_KEY);
  const currency = localStorage.getItem(ADMIN_CURRENCY_KEY);
  const dateFormat = localStorage.getItem(ADMIN_DATE_FORMAT_KEY);
  const sessionTimeout = localStorage.getItem(ADMIN_SESSION_TIMEOUT_KEY);

  return {
    compactSidebar: readBoolean(ADMIN_COMPACT_SIDEBAR_KEY, DEFAULT_SETTINGS.compactSidebar),
    currency: currency === "USD" || currency === "EUR" ? currency : DEFAULT_SETTINGS.currency,
    dateFormat:
      dateFormat === "MM/DD/YYYY" || dateFormat === "YYYY-MM-DD" ? dateFormat : DEFAULT_SETTINGS.dateFormat,
    sessionTimeout:
      sessionTimeout === "15" || sessionTimeout === "30" || sessionTimeout === "60" || sessionTimeout === "never"
        ? sessionTimeout
        : DEFAULT_SETTINGS.sessionTimeout,
    theme: theme === "dark" ? "dark" : DEFAULT_SETTINGS.theme,
    twoFactorEnabled: readBoolean(ADMIN_TWO_FACTOR_KEY, DEFAULT_SETTINGS.twoFactorEnabled)
  };
}

function persistSettings(settings: AdminSettingsState) {
  localStorage.setItem(ADMIN_THEME_KEY, settings.theme);
  localStorage.setItem(ADMIN_COMPACT_SIDEBAR_KEY, String(settings.compactSidebar));
  localStorage.setItem(ADMIN_TWO_FACTOR_KEY, String(settings.twoFactorEnabled));
  localStorage.setItem(ADMIN_SESSION_TIMEOUT_KEY, settings.sessionTimeout);
  localStorage.setItem(ADMIN_CURRENCY_KEY, settings.currency);
  localStorage.setItem(ADMIN_DATE_FORMAT_KEY, settings.dateFormat);
  document.documentElement.dataset.theme = settings.theme;
  window.dispatchEvent(new Event(ADMIN_SETTINGS_EVENT));
}

export default function AdminSettingsPage() {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const { showToast } = useToast();
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordForm, setPasswordForm] = useState<PasswordForm>({
    confirmPassword: "",
    currentPassword: "",
    newPassword: ""
  });
  const [settings, setSettings] = useState<AdminSettingsState>(() => readSettings());

  useEffect(() => {
    const next = readSettings();
    setSettings(next);
    document.documentElement.dataset.theme = next.theme;
  }, []);

  const updateSettings = (
    updater: AdminSettingsState | ((current: AdminSettingsState) => AdminSettingsState),
    message = "Settings saved"
  ) => {
    setSettings((current) => {
      const next = typeof updater === "function" ? updater(current) : updater;
      persistSettings(next);
      return next;
    });

    showToast({
      title: message,
      message: "Your admin preferences were updated successfully.",
      tone: "success"
    });
  };

  const handlePasswordChange = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordError("");

    if (!user) {
      setPasswordError("Admin session is missing.");
      return;
    }

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordError("All password fields are required.");
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("New password and confirm password must match.");
      return;
    }

    if (passwordForm.currentPassword === passwordForm.newPassword) {
      setPasswordError("New password must be different from the current password.");
      return;
    }

    setIsUpdatingPassword(true);

    try {
      await api.login(user.email, passwordForm.currentPassword);
      await api.resetPassword(user.email, passwordForm.newPassword);
      await logout();
      showToast({
        title: "Password updated",
        message: "Your password was changed successfully. Please sign in again.",
        tone: "success"
      });
      navigate("/login", { replace: true });
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Unable to change password.");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <section className="grid gap-4 admin-settings-page">
      <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.04em] text-slate-900">Settings</h1>
            <p className="mt-1 text-sm text-slate-500">Manage your admin preferences and app experience.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
          <div className="grid gap-4">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-orange-50 text-orange-600">
                <Palette className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Appearance</h2>
                <p className="mt-1 text-xs text-slate-500">Theme and layout preferences for the admin workspace.</p>
              </div>
            </div>

            <div className="grid gap-3">
              <SettingsToggle
                description="Switch the admin workspace between light and dark theme instantly."
                icon={MoonStar}
                isEnabled={settings.theme === "dark"}
                label="Dark Mode"
                onToggle={() =>
                  updateSettings((current) => ({
                    ...current,
                    theme: current.theme === "dark" ? "light" : "dark"
                  }))
                }
              />
              <SettingsToggle
                description="Collapse the sidebar into a tighter icon-first layout."
                icon={MonitorCog}
                isEnabled={settings.compactSidebar}
                label="Compact Sidebar"
                onToggle={() =>
                  updateSettings((current) => ({
                    ...current,
                    compactSidebar: !current.compactSidebar
                  }))
                }
              />
            </div>
          </div>
        </article>

        <article className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
          <div className="grid gap-4">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-orange-50 text-orange-600">
                <LockKeyhole className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Security</h2>
                <p className="mt-1 text-xs text-slate-500">Protect your admin access and session controls.</p>
              </div>
            </div>

            <div className="grid gap-3">
              <SettingsToggle
                description="Enable an extra protection flag for your admin account."
                icon={ShieldCheck}
                isEnabled={settings.twoFactorEnabled}
                label="Two Factor Auth"
                onToggle={() =>
                  updateSettings((current) => ({
                    ...current,
                    twoFactorEnabled: !current.twoFactorEnabled
                  }))
                }
              />

              <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                Session Timeout
                <select
                  className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                  onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                    updateSettings((current) => ({
                      ...current,
                      sessionTimeout: event.target.value as AdminSettingsState["sessionTimeout"]
                    }))
                  }
                  value={settings.sessionTimeout}
                >
                  <option value="15">15 min</option>
                  <option value="30">30 min</option>
                  <option value="60">1 hour</option>
                  <option value="never">Never</option>
                </select>
              </label>

              <button
                className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                onClick={() => setIsChangePasswordOpen(true)}
                type="button"
              >
                <LockKeyhole className="h-4 w-4" />
                Change Password
              </button>
            </div>
          </div>
        </article>

        <article className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)]">
          <div className="grid gap-4">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-orange-50 text-orange-600">
                <Clock3 className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Store Settings</h2>
                <p className="mt-1 text-xs text-slate-500">Regional display rules for the admin storefront data.</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                Currency
                <select
                  className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                  onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                    updateSettings((current) => ({
                      ...current,
                      currency: event.target.value as AdminSettingsState["currency"]
                    }))
                  }
                  value={settings.currency}
                >
                  <option value="INR">INR ₹</option>
                  <option value="USD">USD $</option>
                  <option value="EUR">EUR €</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-xs font-medium text-slate-600">
                Date Format
                <select
                  className="h-10 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:bg-white"
                  onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                    updateSettings((current) => ({
                      ...current,
                      dateFormat: event.target.value as AdminSettingsState["dateFormat"]
                    }))
                  }
                  value={settings.dateFormat}
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </label>
            </div>
          </div>
        </article>

        <article className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_14px_30px_rgba(15,23,42,0.05)] xl:col-span-2">
          <div className="grid gap-4">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-orange-50 text-orange-600">
                <Database className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-semibold tracking-[-0.03em] text-slate-900">Data</h2>
                <p className="mt-1 text-xs text-slate-500">Clear transient admin cache or restore the default preferences.</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-700"
                onClick={() => {
                  sessionStorage.clear();
                  showToast({
                    title: "Settings saved",
                    message: "Admin cache was cleared successfully.",
                    tone: "success"
                  });
                }}
                type="button"
              >
                <Database className="h-4 w-4" />
                Clear Cache
              </button>
              <button
                className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-rose-200 px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
                onClick={() => setIsResetConfirmOpen(true)}
                type="button"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Settings
              </button>
            </div>
          </div>
        </article>
      </div>

      {isChangePasswordOpen ? (
        <div className="dialog-backdrop" role="presentation">
          <div aria-modal="true" className="dialog-card w-full max-w-[480px]" role="dialog">
            <div className="dialog-copy">
              <h3>Change Password</h3>
              <p>Confirm your current password, then set a new password for this admin account.</p>
            </div>

            <form className="grid gap-3" onSubmit={handlePasswordChange}>
              <label>
                Current Password
                <input
                  onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))}
                  type="password"
                  value={passwordForm.currentPassword}
                />
              </label>
              <label>
                New Password
                <input
                  onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))}
                  type="password"
                  value={passwordForm.newPassword}
                />
              </label>
              <label>
                Confirm Password
                <input
                  onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))}
                  type="password"
                  value={passwordForm.confirmPassword}
                />
              </label>

              {passwordError ? <p className="text-sm font-medium text-rose-600">{passwordError}</p> : null}

              <div className="dialog-actions">
                <button
                  className="ghost-button"
                  onClick={() => {
                    setIsChangePasswordOpen(false);
                    setPasswordError("");
                    setPasswordForm({ confirmPassword: "", currentPassword: "", newPassword: "" });
                  }}
                  type="button"
                >
                  Cancel
                </button>
                <button className="primary-button" disabled={isUpdatingPassword} type="submit">
                  {isUpdatingPassword ? "Updating..." : "Save Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {isResetConfirmOpen ? (
        <div className="dialog-backdrop" role="presentation">
          <div aria-modal="true" className="dialog-card w-full max-w-[420px]" role="dialog">
            <div className="dialog-copy">
              <h3>Reset Settings</h3>
              <p>This will restore the admin panel preferences to their default values.</p>
            </div>

            <div className="dialog-actions">
              <button className="ghost-button" onClick={() => setIsResetConfirmOpen(false)} type="button">
                Cancel
              </button>
              <button
                className="primary-button"
                onClick={() => {
                  persistSettings(DEFAULT_SETTINGS);
                  setSettings(DEFAULT_SETTINGS);
                  setIsResetConfirmOpen(false);
                  showToast({
                    title: "Settings saved",
                    message: "Admin settings were reset to defaults.",
                    tone: "success"
                  });
                }}
                type="button"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function SettingsToggle({
  description,
  icon: Icon,
  isEnabled,
  label,
  onToggle
}: {
  description: string;
  icon: typeof ChevronRight;
  isEnabled: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-2xl bg-white text-orange-600 shadow-[0_8px_20px_rgba(15,23,42,0.05)]">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>
      </div>
      <button
        aria-pressed={isEnabled}
        className={`relative h-7 w-12 rounded-full transition ${isEnabled ? "bg-orange-500" : "bg-slate-300"}`}
        onClick={onToggle}
        type="button"
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${
            isEnabled ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

