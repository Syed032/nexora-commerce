import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [confirmedEmail, setConfirmedEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    setConfirmedEmail("");

    try {
      const response = await api.forgotPassword(email);
      setMessage(response.message);
      setConfirmedEmail(response.email ?? email.trim().toLowerCase());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to prepare password reset.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-clean-shell">
      <form className="auth-clean-card" onSubmit={handleSubmit}>
        <div className="auth-clean-header">
          <p className="eyebrow">Account Recovery</p>
          <h1>Forgot password</h1>
          <p className="muted-text">
            Enter your email address and we will take you to a page where you can change your password.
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

        {message && !confirmedEmail ? <p className="success-text">{message}</p> : null}
        {error && <p className="error-text">{error}</p>}
        {confirmedEmail && (
          <div className="status-message">
            <p className="font-semibold text-slate-700">You can change your password here.</p>
            <button
              className="primary-button wide"
              onClick={() => navigate(`/reset-password?email=${encodeURIComponent(confirmedEmail)}`)}
              type="button"
            >
              Click Here
            </button>
          </div>
        )}

        {!confirmedEmail ? (
          <button className="primary-button wide" disabled={loading} type="submit">
            {loading ? "Preparing..." : "Continue"}
          </button>
        ) : null}

        <p className="muted-text auth-switch-text">
          Back to <Link to="/login">Login</Link>
        </p>
      </form>
    </section>
  );
}
