import { ShoppingBag } from "lucide-react";
import { ChangeEvent, FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AppButton from "../components/ui/AppButton";
import InputField from "../components/ui/InputField";
import SurfaceCard from "../components/ui/SurfaceCard";
import { useAuth } from "../features/auth/AuthContext";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("customer@secureordering.com");
  const [password, setPassword] = useState("Customer@123");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const signedInUser = await login(email, password);
      navigate(signedInUser.role === "Admin" ? "/admin" : "/shop", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to login.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-[linear-gradient(180deg,#fffaf5_0%,#fff7ed_100%)] px-4 py-6 sm:px-6">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] max-w-[520px] place-items-center">
        <SurfaceCard className="w-full p-6 sm:p-8">
          <div className="grid gap-6">
            <div className="grid justify-items-center gap-4 text-center">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[linear-gradient(135deg,#f97316,#fb923c)] text-white shadow-[0_14px_28px_rgba(249,115,22,0.2)]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div className="grid gap-2">
                <h1 className="text-[1.9rem] font-black tracking-[-0.05em] text-[#111827]">Sign in to your account</h1>
                <p className="text-sm leading-6 text-[#6b7280]">
                  Welcome back, please enter your details.
                </p>
              </div>
            </div>

            <form className="grid gap-4" onSubmit={handleSubmit}>
              <InputField
                label="Email"
                onChange={(event: ChangeEvent<HTMLInputElement>) => setEmail(event.target.value)}
                type="email"
                value={email}
              />
              <InputField
                label="Password"
                onChange={(event: ChangeEvent<HTMLInputElement>) => setPassword(event.target.value)}
                type="password"
                value={password}
              />

              <div className="flex items-center justify-between gap-3 text-sm">
                <label className="flex items-center gap-2 text-[#6b7280]">
                  <input checked={rememberMe} onChange={() => setRememberMe((current) => !current)} type="checkbox" />
                  Remember me
                </label>
                <Link className="font-semibold text-[#c2410c]" to="/forgot-password">
                  Forgot password
                </Link>
              </div>

              {error && <p className="text-sm font-medium text-[#dc2626]">{error}</p>}

              <AppButton disabled={loading} type="submit" wide>
                {loading ? "Signing in..." : "Sign In"}
              </AppButton>
            </form>

            <p className="text-center text-sm text-[#6b7280]">
              Don&apos;t have an account?{" "}
              <Link className="font-semibold text-[#c2410c]" to="/register">
                Sign Up
              </Link>
            </p>
          </div>
        </SurfaceCard>
      </div>
    </section>
  );
}
