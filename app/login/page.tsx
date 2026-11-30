"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";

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
    <div className="flex items-center justify-center min-h-screen bg-gray-600 px-4">
      <div className="w-full max-w-sm h-[450px] bg-white rounded-lg shadow-md flex flex-col">
        {/* Tabs docked at top */}
        <div className="flex justify-around border-b p-4">
          <button
            onClick={() => setActiveTab("login")}
            className={`font-semibold ${
              activeTab === "login" ? "text-blue-600" : "text-gray-600"
            }`}
          >
            Login
          </button>
          <button
            onClick={() => setActiveTab("register")}
            className={`font-semibold ${
              activeTab === "register" ? "text-green-600" : "text-gray-600"
            }`}
          >
            Register
          </button>
        </div>

        {/* Content area */}
        <div className="flex-1 p-6 flex flex-col">
          {/* Login Form */}
          {activeTab === "login" && (
            <form onSubmit={handleLogin} className="flex flex-col h-full">
              <div className="space-y-4">
                <input
                  type="email"
                  placeholder="Email"
                  autoComplete="email"
                  className="w-full border border-gray-500 p-2 rounded 
                  placeholder-gray-500 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-400"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />

                {/* Password with toggle */}
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    autoComplete="current-password"
                    className="w-full border border-gray-500 p-2 rounded 
                  placeholder-gray-500 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-400"
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="h-6 w-5" />
                    ) : (
                      <EyeIcon className="h-6 w-5" />
                    )}
                  </button>
                </div>
                
                {/* Forgot password link */}
                <a href="#" className="text-sm text-blue-600 hover:underline">
                  Forgot password?
                </a>
              </div>

              <button
                type="submit"
                className="mt-auto rounded border border-gray-500 bg-white px-4 py-3 font-medium text-gray-900 hover:bg-gray-100"
              >
                Login
              </button>
            </form>
          )}

          {/* Registration Form */}
{activeTab === "register" && (
  <form onSubmit={handleRegister} className="flex flex-col h-full">
    <div className="space-y-4">
      <input
        type="text"
        placeholder="Username"
        className="w-full border border-gray-500 p-2 rounded 
        placeholder-gray-500 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-400"
        value={form.username}
        onChange={e => setForm({ ...form, username: e.target.value })}
      />
      <input
        type="email"
        placeholder="Email"
        autoComplete="email"
        className="w-full border border-gray-500 p-2 rounded 
        placeholder-gray-500 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-400"
        value={form.email}
        onChange={e => setForm({ ...form, email: e.target.value })}
      />

        {/* Password with toggle */}
          <div className="relative">
                  <input
                    type={showRegisterPassword ? "text" : "password"}
                    placeholder="Password"
                    autoComplete="new-password"
                    className="w-full border border-gray-500 p-2 rounded 
                    placeholder-gray-500 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-400"
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                    className="absolute right-2 top-2 text-gray-500 hover:text-gray-700"
                  >
                    {showRegisterPassword ? (
                      <EyeSlashIcon className="h-5 w-5" />
                    ) : (
                      <EyeIcon className="h-5 w-5" />
                    )}
                  </button>
                </div>

                {/* Confirm Password with toggle */}
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm Password"
                    autoComplete="new-password"
                    className="w-full border border-gray-500 p-2 rounded 
                    placeholder-gray-500 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-400"
                    value={form.confirmPassword}
                    onChange={e => setForm({ ...form, confirmPassword: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2 top-2 text-gray-500 hover:text-gray-700"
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
                className="mt-auto w-full rounded border border-gray-500 bg-white py-3 font-medium text-gray-900 hover:bg-gray-100"
              >
                Register
              </button>
            </form>
          )}
          {error && (
            <div className="mt-4 text-center">
              <p className="text-gray-800">{error}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
