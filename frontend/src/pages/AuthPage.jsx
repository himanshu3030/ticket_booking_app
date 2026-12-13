import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import * as api from "../api";
import { useAuth } from "../auth";
import { Button, ErrorNote, Field, inputClass } from "../components/ui";

export default function AuthPage({ mode = "login" }) {
  const isRegister = mode === "register";
  const { user, signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setShowPassword(false);
    setError("");
  }, [mode]);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const result = isRegister
        ? await api.register(email, password)
        : await api.login(email, password);
      signIn(result);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-10 py-8 sm:py-14 lg:flex-row lg:items-center lg:justify-between">
      <div className="max-w-md space-y-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {isRegister
            ? "Create your account and reserve your spot."
            : "Sign in to book your next live event."}
        </h1>
        <p className="text-base leading-relaxed text-ink/75">
          {isRegister
            ? "One account lets you browse upcoming shows, hold seats in seconds, and manage your passes."
            : "Pick up where you left off to explore upcoming concerts, conferences, sports, and theatre."}
        </p>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-ink/12 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="font-display text-xl font-bold text-ink">
          {isRegister ? "Sign up" : "Log in"}
        </h2>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <ErrorNote message={error} />

          <Field id="auth-email" label="Email">
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
          </Field>

          <Field
            id="auth-password"
            label="Password"
            hint={isRegister ? "At least 8 characters" : undefined}
          >
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={isRegister ? 8 : undefined}
                maxLength={isRegister ? 128 : undefined}
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby={isRegister ? "auth-password-hint" : undefined}
                className={`${inputClass} pr-16`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute inset-y-1 right-1 rounded-md px-2.5 text-xs font-semibold text-ink/75 hover:bg-paper hover:text-ink"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </Field>

          <Button type="submit" disabled={busy} className="w-full">
            {busy
              ? isRegister
                ? "Creating account..."
                : "Signing in..."
              : isRegister
                ? "Create account"
                : "Log in"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-ink/70">
          {isRegister ? "Already have an account? " : "New to Ticketbox? "}
          <Link
            to={isRegister ? "/login" : "/register"}
            className="font-semibold text-indigo hover:underline"
          >
            {isRegister ? "Log in" : "Sign up"}
          </Link>
        </p>
      </div>
    </section>
  );
}
