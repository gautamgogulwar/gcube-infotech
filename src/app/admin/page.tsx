"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendPasswordResetEmail } from "firebase/auth";
import { adminSignIn } from "@/lib/admin";
import { firebaseConfigured, getAuthClient } from "@/lib/firebase";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await adminSignIn(email.trim(), password);
      router.replace("/admin/dashboard");
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setError(
        code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")
          ? "Incorrect email or password."
          : code.includes("too-many-requests")
            ? "Too many attempts. Please wait a few minutes and try again."
            : (err as Error).message || "Sign-in failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setError(null);
    if (!email.trim()) return setError("Enter your email address first.");
    try {
      await sendPasswordResetEmail(getAuthClient(), email.trim());
    } catch {
      /* don't reveal whether the account exists */
    }
    setInfo("If this email belongs to the admin account, a password-reset link has been sent.");
  }

  return (
    <div className="login-wrap">
      <div className="login-theme"><ThemeToggle /></div>
      <form className="login-card glass" onSubmit={submit} noValidate>
        <div className="logo"><Logo height={48} href={null} /></div>
        <h1>Admin sign in</h1>
        <p className="muted small" style={{ textAlign: "center", marginBottom: 24 }}>Authorised administrator only.</p>
        {!firebaseConfigured && <div className="alert alert--warning" style={{ marginBottom: 16 }}>Firebase is not configured for this build.</div>}
        {error && <div className="alert alert--error" role="alert" style={{ marginBottom: 16 }}>{error}</div>}
        {info && <div className="alert alert--success" role="status" style={{ marginBottom: 16 }}>{info}</div>}
        <div className="field" style={{ marginBottom: 16 }}>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field" style={{ marginBottom: 20 }}>
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button className="btn btn--primary btn--block" disabled={busy || !email || !password}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p style={{ textAlign: "center", marginTop: 16, marginBottom: 0 }}>
          <button type="button" className="link-btn small" onClick={reset}>Forgot password?</button>
        </p>
      </form>
    </div>
  );
}
