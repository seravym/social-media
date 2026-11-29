"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const LENGTH = 6;
const COOLDOWN = 30;

export default function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";

  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(COOLDOWN);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  function setDigit(i: number, value: string) {
    const d = value.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[i] = d;
      return next;
    });
    if (d && i < LENGTH - 1) refs.current[i + 1]?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      refs.current[i - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!text) return;
    e.preventDefault();
    const next = Array(LENGTH).fill("");
    text.split("").forEach((c, idx) => (next[idx] = c));
    setDigits(next);
    refs.current[Math.min(text.length, LENGTH - 1)]?.focus();
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setInfo("");
    const code = digits.join("");
    if (code.length !== LENGTH) {
      setError("Masukkan 6 digit kode");
      return;
    }
    setLoading(true);

    const res = await fetch("/api/auth/verifyotp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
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

  async function handleResend() {
    if (seconds > 0) return;
    setError("");
    setInfo("");
    const res = await fetch("/api/auth/resend-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.error ?? "Gagal mengirim ulang");
      return;
    }
    setInfo("Kode baru dikirim.");
    setDigits(Array(LENGTH).fill(""));
    setSeconds(COOLDOWN);
    refs.current[0]?.focus();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex justify-center gap-2 sm:gap-3">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={d}
            onChange={(e) => setDigit(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={handlePaste}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={1}
            aria-label={`Digit ${i + 1}`}
            className="h-12 w-10 rounded-xl border border-line bg-surface text-center text-xl font-semibold text-[#171717] outline-none focus:border-accent focus:ring-2 focus:ring-accent sm:h-16 sm:w-14 sm:text-2xl"
          />
        ))}
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
      )}
      {info && (
        <p className="rounded-xl bg-accent-soft px-4 py-2 text-sm text-accent">{info}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full cursor-pointer rounded-full bg-accent py-3 text-lg font-bold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Loading..." : "Verifikasi"}
      </button>

      <p className="text-center text-sm text-muted">
        Tidak menerima kode?{" "}
        <button
          type="button"
          onClick={handleResend}
          disabled={seconds > 0}
          className="font-bold text-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          {seconds > 0 ? `Kirim ulang (${seconds}s)` : "Kirim ulang"}
        </button>
      </p>
    </form>
  );
}