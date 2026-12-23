import { useState } from "react";
import api, { errorMessage } from "../api";
import Logo from "../components/Logo";

function AuthPage({ onSignIn }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post(isNew ? "/auth/register" : "/auth/login", body);
      onSignIn(data);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const switchMode = () => {
    setIsNew(!isNew);
    setError("");
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-10">
      <Logo />
      <h1 className="mt-10 text-3xl font-semibold tracking-tight">
        {isNew ? "Create your account" : "Sign in"}
      </h1>
      <p className="mt-2 text-muted">
        {isNew ? "Your tasks are visible only to you." : "Pick up where you left off."}
      </p>

      <form onSubmit={submit} className="mt-8 grid gap-5">
        {isNew && (
          <label className="grid gap-1.5 text-sm font-medium">
            Name
            <input className="field" name="name" autoComplete="name" required minLength={2} maxLength={60} />
          </label>
        )}
        <label className="grid gap-1.5 text-sm font-medium">
          Email
          <input className="field" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Password
          <input
            className="field"
            name="password"
            type="password"
            autoComplete={isNew ? "new-password" : "current-password"}
            required
            minLength={isNew ? 8 : undefined}
          />
          {isNew && <span className="font-normal text-muted">At least 8 characters</span>}
        </label>

        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-high">
            {error}
          </p>
        )}

        <button className="btn-primary min-h-11" disabled={busy}>
          {isNew
            ? busy ? "Creating account…" : "Create account"
            : busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-muted">
        {isNew ? "Already have an account?" : "New here?"}{" "}
        <button
          type="button"
          onClick={switchMode}
          className="py-2 font-semibold text-accent underline underline-offset-4"
        >
          {isNew ? "Sign in" : "Create an account"}
        </button>
      </p>
    </main>
  );
}

export default AuthPage;
