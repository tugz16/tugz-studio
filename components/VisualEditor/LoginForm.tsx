"use client";
import { useState } from "react";
import { Logo } from "../ui/Logo";

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password");
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      if (r.ok) return location.reload();
      setError((await r.json()).error ?? "Sign-in failed.");
    } catch {
      setError("Could not reach the server. Check your connection.");
    }
    setBusy(false);
  };
  return (
    <main className="diagonals grid min-h-dvh place-items-center p-5">
      <form onSubmit={submit} className="w-full max-w-sm border border-line bg-surface p-8">
        <Logo src="/branding/tugz-logo.webp" name="TUGZ Studio" height={84} eager />
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Site Editor</h1>
        <label htmlFor="password" className="mt-6 mb-2 block text-sm font-semibold">Admin password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" aria-invalid={error ? true : undefined} aria-describedby="login-error" />
        <p id="login-error" role="alert" className="mt-2 text-sm text-[#ff8f85]">{error}</p>
        <button type="submit" disabled={busy} className="btn btn-primary mt-5 w-full">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
