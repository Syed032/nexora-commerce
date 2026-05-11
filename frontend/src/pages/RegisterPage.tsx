import { ShoppingBag } from "lucide-react";
import { ChangeEvent, FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppButton from "../components/ui/AppButton";
import InputField from "../components/ui/InputField";
import SurfaceCard from "../components/ui/SurfaceCard";
import { useAuth } from "../features/auth/AuthContext";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    try {
      const signedInUser = await register(form.fullName, form.email, form.password);
      navigate(signedInUser.role === "Admin" ? "/admin" : "/shop", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-[linear-gradient(180deg,#fffaf5_0%,#fff7ed_100%)] px-4 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-[460px] items-center justify-center sm:min-h-[calc(100vh-3rem)]">
        <SurfaceCard className="w-full p-4 sm:p-5">
          <div className="grid gap-4">
            <div className="grid justify-items-center gap-2.5 text-center">
              <div className="grid h-9 w-9 place-items-center rounded-2xl bg-[linear-gradient(135deg,#f97316,#fb923c)] text-white shadow-[0_10px_18px_rgba(249,115,22,0.16)]">
                <ShoppingBag className="h-4.5 w-4.5" />
              </div>
              <div className="grid gap-1">
                <h1 className="text-[1.5rem] font-black tracking-[-0.05em] text-[#111827]">Create your account</h1>
                <p className="text-[13px] leading-5 text-[#6b7280]">
                  Start your journey by creating your account.
                </p>
              </div>
            </div>

            <form className="grid gap-3" onSubmit={handleSubmit}>
              <InputField
                className="px-3.5 py-2.5 text-sm"
                label="Full Name"
                onChange={(event: ChangeEvent<HTMLInputElement>) => setForm({ ...form, fullName: event.target.value })}
                type="text"
                value={form.fullName}
              />
              <InputField
                className="px-3.5 py-2.5 text-sm"
                label="Email"
                onChange={(event: ChangeEvent<HTMLInputElement>) => setForm({ ...form, email: event.target.value })}
                type="email"
                value={form.email}
              />
              <InputField
                className="px-3.5 py-2.5 text-sm"
                label="Password"
                onChange={(event: ChangeEvent<HTMLInputElement>) => setForm({ ...form, password: event.target.value })}
                type="password"
                value={form.password}
              />
              <InputField
                className="px-3.5 py-2.5 text-sm"
                label="Confirm Password"
                onChange={(event: ChangeEvent<HTMLInputElement>) => setForm({ ...form, confirmPassword: event.target.value })}
                type="password"
                value={form.confirmPassword}
              />

              {error && <p className="text-xs font-medium text-[#dc2626]">{error}</p>}

              <AppButton className="h-9 text-sm" disabled={loading} type="submit" wide>
                {loading ? "Creating account..." : "Create Account"}
              </AppButton>
            </form>

            <p className="text-center text-[13px] text-[#6b7280]">
              Already have an account?{" "}
              <Link className="font-semibold text-[#c2410c]" to="/login">
                Sign In
              </Link>
            </p>
          </div>
        </SurfaceCard>
      </div>
    </section>
  );
}
