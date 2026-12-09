"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { clearSessionStartedAt } from "@/lib/sessionIdle";

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ email: "", password: "", username: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  setError(""); // clear old error

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.email, password: form.password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Login failed");
    } else {
      // A sign-in starts a fresh 12-hour hard-cap window; a leftover value from a
      // previous session would otherwise shorten the new one.
      clearSessionStartedAt();
      router.push("/dashboard");
    }
  } catch {
    setError("Something went wrong");
  }
};

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    // Mirror the server's password policy so the user sees the rule immediately.
    const passwordBytes = new TextEncoder().encode(form.password).length;
    const passwordOkay =
      form.password.length >= 8
      && passwordBytes <= 72
      && /[A-Z]/.test(form.password)
      && /[0-9]/.test(form.password)
      && /[^\p{L}\p{N}\s]/u.test(form.password);
    if (!passwordOkay) {
      setError("Password must be 8-72 characters and include an uppercase letter, a number, and a special character");
      return;
    }

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          password: form.password,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Registration failed");
        return;
      }

      setError(data.message || "Registration received. An administrator must verify your account before you can log in.");
    } catch {
      setError("Something went wrong");
    }
  };

  return (
    <div className="relative flex min-h-screen items-start justify-start overflow-y-auto px-4 py-10 sm:px-8 lg:px-16">
      {/* Background image pinned to the viewport; the extra height covers the scrolled page too */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[100lvh] bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/login-bg.png')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[100lvh] bg-gradient-to-r from-[#1c1710]/65 via-[#241d13]/35 to-transparent"
      />

      {/* Auth card — anchored top-left so it grows downward, never shifting the brand */}
      <div className="relative z-10 w-full max-w-[400px]">
        {/* Brand */}
        <div className="mb-6">
          <h1 className="font-serif text-2xl font-semibold tracking-[0.2em] text-[#f6ecd4]">HRDB</h1>
          <p className="mt-1 text-[11px] uppercase tracking-[0.3em] text-[#c9b98f]">Staff Portal</p>
        </div>

        <div className="rounded-2xl border border-white/20 bg-white/10 p-7 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.6)] backdrop-blur-md">
          {/* Heading */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-[#fbf5e6]">
              {activeTab === "login" ? "Sign in to your account" : "Create an account"}
            </h2>
            <p className="mt-1 text-xs text-[#e8ddc6]/70">
              {activeTab === "login"
                ? "Enter your credentials to continue."
                : "Your account will need administrator approval."}
            </p>
          </div>

          {/* Tabs */}
          <div
            role="tablist"
            aria-label="Account access"
            className="mb-6 grid grid-cols-2 rounded-lg border border-white/20 bg-black/15 p-1"
          >
            <button
              role="tab"
              aria-selected={activeTab === "login"}
              onClick={() => setActiveTab("login")}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                activeTab === "login"
                  ? "bg-[#f6ecd4] text-[#3a2f1c] shadow-sm"
                  : "text-[#e8ddc6]/75 hover:text-[#fbf5e6]"
              }`}
            >
              Login
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "register"}
              onClick={() => setActiveTab("register")}
              className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                activeTab === "register"
                  ? "bg-[#f6ecd4] text-[#3a2f1c] shadow-sm"
                  : "text-[#e8ddc6]/75 hover:text-[#fbf5e6]"
              }`}
            >
              Register
            </button>
          </div>

          {/* Login Form */}
          {activeTab === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="login-email" className="block text-xs font-medium text-[#e8ddc6]/80">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@company.com"
                  autoComplete="email"
                  required
                  className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2.5 text-sm text-[#fbf5e6] placeholder-[#cbbfa4]/60 outline-none transition-colors focus:border-[#e6c974] focus:bg-white/15 focus:ring-2 focus:ring-[#e6c974]/30"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="block text-xs font-medium text-[#e8ddc6]/80">
                    Password
                  </label>
                  <a href="#" className="text-xs text-[#e6c974] hover:underline">
                    Forgot password?
                  </a>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2.5 pr-11 text-sm text-[#fbf5e6] placeholder-[#cbbfa4]/60 outline-none transition-colors focus:border-[#e6c974] focus:bg-white/15 focus:ring-2 focus:ring-[#e6c974]/30"
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#e8ddc6]/60 hover:text-[#fbf5e6]"
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="h-5 w-5" />
                    ) : (
                      <EyeIcon className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 w-full rounded-lg bg-[#f6ecd4] px-4 py-2.5 text-sm font-semibold text-[#3a2f1c] transition-colors hover:bg-[#fff8e8]"
              >
                Sign in
              </button>
            </form>
          )}

          {/* Registration Form */}
          {activeTab === "register" && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="reg-username" className="block text-xs font-medium text-[#e8ddc6]/80">
                  Username
                </label>
                <input
                  id="reg-username"
                  type="text"
                  placeholder="Your name"
                  required
                  className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2.5 text-sm text-[#fbf5e6] placeholder-[#cbbfa4]/60 outline-none transition-colors focus:border-[#e6c974] focus:bg-white/15 focus:ring-2 focus:ring-[#e6c974]/30"
                  value={form.username}
                  onChange={e => setForm({ ...form, username: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="reg-email" className="block text-xs font-medium text-[#e8ddc6]/80">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  placeholder="you@company.com"
                  autoComplete="email"
                  required
                  className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2.5 text-sm text-[#fbf5e6] placeholder-[#cbbfa4]/60 outline-none transition-colors focus:border-[#e6c974] focus:bg-white/15 focus:ring-2 focus:ring-[#e6c974]/30"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="reg-password" className="block text-xs font-medium text-[#e8ddc6]/80">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showRegisterPassword ? "text" : "password"}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    required
                    className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2.5 pr-11 text-sm text-[#fbf5e6] placeholder-[#cbbfa4]/60 outline-none transition-colors focus:border-[#e6c974] focus:bg-white/15 focus:ring-2 focus:ring-[#e6c974]/30"
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                    aria-label={showRegisterPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#e8ddc6]/60 hover:text-[#fbf5e6]"
                  >
                    {showRegisterPassword ? (
                      <EyeSlashIcon className="h-5 w-5" />
                    ) : (
                      <EyeIcon className="h-5 w-5" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] leading-snug text-[#cbbfa4]/60">
                  8+ characters, with an uppercase letter, a number and a symbol.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#e8ddc6]/80">
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="reg-confirm"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    required
                    className="w-full rounded-lg border border-white/25 bg-white/10 px-3 py-2.5 pr-11 text-sm text-[#fbf5e6] placeholder-[#cbbfa4]/60 outline-none transition-colors focus:border-[#e6c974] focus:bg-white/15 focus:ring-2 focus:ring-[#e6c974]/30"
                    value={form.confirmPassword}
                    onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#e8ddc6]/60 hover:text-[#fbf5e6]"
                  >
                    {showConfirmPassword ? (
                      <EyeSlashIcon className="h-5 w-5" />
                    ) : (
                      <EyeIcon className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 w-full rounded-lg bg-[#f6ecd4] px-4 py-2.5 text-sm font-semibold text-[#3a2f1c] transition-colors hover:bg-[#fff8e8]"
              >
                Create account
              </button>
            </form>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[#d98b74]/40 bg-[#d98b74]/15 px-3 py-2 text-sm text-[#ffd9cd]"
            >
              {error}
            </div>
          )}
        </div>

        <p className="mt-4 text-[11px] text-[#c9b98f]/70">
          Authorized staff only
        </p>
      </div>
    </div>
  );
}
