import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";

const passwordHint = "Use 8+ characters with uppercase, lowercase, number, and special character.";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialEmail = useMemo(() => searchParams.get("email") ?? "", [searchParams]);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      setLoading(false);
      return;
    }

    try {
      const response = await api.resetPassword(email, password);
      setMessage(response.message);
      window.setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reset password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-clean-shell">
      <form className="auth-clean-card" onSubmit={handleSubmit}>
        <div className="auth-clean-header">
          <p className="eyebrow">Change Password</p>
          <h1>Reset password</h1>
          <p className="muted-text">
            Confirm your email address and choose a new password below.
          </p>
        </div>

        <label>
          Email Address
          <input
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            value={email}
          />
        </label>

        <label>
          New Password
          <input
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            value={password}
          />
        </label>

        <label>
          Confirm Password
          <input
            onChange={(event) => setConfirmPassword(event.target.value)}
            type="password"
            value={confirmPassword}
          />
        </label>

        <p className="muted-text">{passwordHint}</p>
        {message && <p className="success-text">{message}</p>}
        {error && <p className="error-text">{error}</p>}

        <button className="primary-button wide" disabled={loading} type="submit">
          {loading ? "Confirming..." : "Confirm"}
        </button>

        <p className="muted-text auth-switch-text">
          Back to <Link to="/login">Login</Link>
        </p>
      </form>
    </section>
  );
}
