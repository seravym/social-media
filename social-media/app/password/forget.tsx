"use client";

import { useState } from "react";

const inputClass =
  "w-full rounded-full border border-line bg-accent-soft px-5 py-3 text-[#171717] outline-none placeholder:text-muted focus:ring-2 focus:ring-accent";

export default function Forget({ onDone }: { onDone: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/forget", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => null);
    setLoading(false);
    if (!res.ok) {
      setError(data?.error ?? "Terjadi kesalahan");
      return;
    }
    onDone(email);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label htmlFor="email" className="font-bold">Email</label>
      <input
        id="email"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        className={inputClass}
      />
      {error && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full cursor-pointer rounded-full bg-accent py-3 text-lg font-bold text-white transition hover:bg-accent-hover disabled:opacity-60"
      >
        {loading ? "Loading..." : "Kirim kode"}
      </button>
    </form>
  );
}