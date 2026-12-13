import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api, getUser } from "../services/api.js";
import logo from "../assets/cloud_hr.png";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const navigate = useNavigate();

  if (getUser()) return <Navigate to="/" replace />;

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await api.post("/auth/login", form);
      localStorage.setItem("user", JSON.stringify(user));
      navigate("/");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <img className="login-logo" src={logo} alt="Cloud 360 HR & Payroll" />
        <h1>Sign in to your account</h1>
        <div className="field">
          <i className="bi bi-envelope" aria-hidden="true" />
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={change}
            autoComplete="email"
            placeholder="Email address"
            aria-label="Email address"
            required
          />
        </div>
        <div className="field">
          <i className="bi bi-lock" aria-hidden="true" />
          <input
            name="password"
            type={show ? "text" : "password"}
            value={form.password}
            onChange={change}
            autoComplete="current-password"
            placeholder="Password"
            aria-label="Password"
            required
          />
          <button
            type="button"
            className="eye"
            onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
          >
            <i className={`bi ${show ? "bi-eye-slash" : "bi-eye"}`} aria-hidden="true" />
          </button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </div>
  );
}