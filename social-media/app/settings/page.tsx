"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  MessageSquare,
  Palette,
  Shield,
  User,
  VolumeX,
} from "lucide-react";
import LogoutButton from "@/components/logoutbutton";

type WhoCanMessage = "everyone" | "following" | "none";

const MENU = [
  {
    href: "/settings/account",
    title: "Informasi akun",
    desc: "Nama, username, email, bio, dan nomor telepon",
    Icon: User,
  },
  {
    href: "/settings/audience",
    title: "Audiens dan penandaan",
    desc: "Siapa yang bisa melihat, membalas, dan menandai kamu",
    Icon: Shield,
  },
  {
    href: "/settings/mute-block",
    title: "Mute dan blokir",
    desc: "Kata, akun yang di-mute, dan akun yang diblokir",
    Icon: VolumeX,
  },
  {
    href: "/settings/display",
    title: "Tampilan dan bahasa",
    desc: "Tema, ukuran huruf, dan bahasa aplikasi",
    Icon: Palette,
  },
  {
    href: "/settings/notifications",
    title: "Notifikasi",
    desc: "Atur notifikasi apa saja yang ingin kamu terima",
    Icon: Bell,
  },
];

const MESSAGE_OPTIONS: { value: WhoCanMessage; label: string }[] = [
  { value: "everyone", label: "Semua orang" },
  { value: "following", label: "Yang diikuti" },
  { value: "none", label: "Tidak ada" },
];

export default function SettingsPage() {
  const [whoCanMessage, setWhoCanMessage] = useState<WhoCanMessage>("everyone");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/settings", { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          data?.whoCanMessage === "everyone" ||
          data?.whoCanMessage === "following" ||
          data?.whoCanMessage === "none"
        ) {
          setWhoCanMessage(data.whoCanMessage);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const handleMessagePolicyChange = async (next: WhoCanMessage) => {
    if (saving || next === whoCanMessage) return;
    const previous = whoCanMessage;
    setWhoCanMessage(next);
    setSaving(true);
    setStatus(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whoCanMessage: next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Gagal menyimpan pengaturan.");
      }
      setStatus({ type: "success", text: "Tersimpan" });
    } catch (e) {
      setWhoCanMessage(previous);
      setStatus({
        type: "error",
        text: e instanceof Error ? e.message : "Gagal menyimpan pengaturan.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-dot-canvas min-h-[calc(100dvh-4rem)] text-slate-900">
      <main className="mx-auto max-w-2xl px-3 py-5 sm:px-4">
        <div className="glass-panel overflow-hidden rounded-2xl">
          <div className="border-b border-white/75 px-5 py-4">
            <h1 className="text-base font-bold text-slate-900">Pengaturan</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Kelola informasi akun, privasi, dan preferensi aplikasimu.
            </p>
          </div>

          <ul className="divide-y divide-white/65">
            {MENU.map(({ href, title, desc, Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-white/60"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#faf0f3] text-[#b85c7a]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {desc}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}

            <li className="px-5 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#faf0f3] text-[#b85c7a]">
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        Privasi pesan langsung
                      </p>
                      {status && (
                        <span
                          className={`text-[11px] font-medium ${
                            status.type === "success"
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {status.text}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Siapa yang boleh mengirim pesan kepadamu
                    </p>
                  </div>
                </div>

                {loading ? (
                  <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200/70" />
                ) : (
                  <div className="inline-flex shrink-0 rounded-lg bg-slate-100/80 p-0.5">
                    {MESSAGE_OPTIONS.map((opt) => {
                      const active = whoCanMessage === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={saving}
                          onClick={() => void handleMessagePolicyChange(opt.value)}
                          className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-60 ${
                            active
                              ? "bg-white font-semibold text-[#9e4865] shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </li>
            <li>
              <LogoutButton />
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}