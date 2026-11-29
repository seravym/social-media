"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
          className="w-full rounded-full border border-[#f4a6b3] bg-[#fff5f5] px-6 py-4 text-lg text-[#171717] outline-none placeholder:text-[#9a7b84] focus:border-[#e0788f] focus:ring-2 focus:ring-[#f9b4bb]"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-lg font-bold">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          placeholder="Password"
          required
          className="w-full rounded-full border border-[#f4a6b3] bg-[#fff5f5] px-6 py-4 text-lg text-[#171717] outline-none placeholder:text-[#9a7b84] focus:border-[#e0788f] focus:ring-2 focus:ring-[#f9b4bb]"
        />
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-2 w-full cursor-pointer rounded-full bg-[#f9b4bb] py-4 text-lg font-bold text-black transition hover:bg-[#f59ba5] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Loading..." : "Login"}
      </button>
    </form>
  );
}