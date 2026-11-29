"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";

const inputClass =
  "w-full rounded-full border border-line bg-accent-soft px-5 py-3 text-base text-[#171717] outline-none placeholder:text-muted focus:ring-2 focus:ring-accent sm:px-6 sm:py-4 sm:text-lg";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(e.currentTarget);

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: form.get("username"),
        password: form.get("password"),
      }),
    });

    const data = await res.json().catch(() => null);
    setLoading(false);

    if (!res.ok) {
      setError(data?.error ?? "Terjadi kesalahan");
      return;
    }

    router.push("/home");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="username" className="text-lg font-bold">
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          placeholder="Username"
          required
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-lg font-bold">
            Password
        </label>
        <div className="relative">
            <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            required
            className={`${inputClass} pr-14`}
            />
            <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer text-muted hover:text-accent"
            >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
        </div>
        </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <Link
        href="/password"
        className="-mt-2 self-end text-sm font-semibold text-accent hover:underline"
        >
        Lupa password?
        </Link>

      <button
        type="submit"
        disabled={loading}
        className="mt-2 w-full cursor-pointer rounded-full bg-accent py-3 text-lg font-bold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 sm:py-4"
      >
        {loading ? "Loading..." : "Login"}
      </button>
    </form>
  );
}