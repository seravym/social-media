"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, X } from "lucide-react";
import type { NotificationDto } from "@/lib/types";
import { NOTIFICATION_ACTION_TEXT } from "@/lib/notifications";

interface GlobalToast {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
}

const AUTH_PREFIXES = ["/login", "/signup", "/verify"];

export function GlobalNotificationToast() {
  const pathname = usePathname();
  const router = useRouter();
  const [toast, setToast] = useState<GlobalToast | null>(null);
  const [toastEnabled, setToastEnabled] = useState(true);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const isAuthRoute = AUTH_PREFIXES.some((p) => pathname?.startsWith(p));

  const showToast = useCallback((next: GlobalToast) => {
    setToast(next);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  useEffect(() => {
    if (isAuthRoute) return;
    let active = true;

    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || typeof data !== "object") return;
        if (typeof data.notifyToast === "boolean") {
          setToastEnabled(data.notifyToast);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [isAuthRoute]);

  useEffect(() => {
    if (isAuthRoute) return;
    let active = true;

    const poll = async (isInitial: boolean) => {
      try {
        const res = await fetch("/api/notifications?tab=all", {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        const incoming: NotificationDto[] = data.items ?? [];

        if (!isInitial && initializedRef.current && toastEnabled) {
          const brandNew = incoming.filter(
            (n) => !seenIdsRef.current.has(n.id) && !n.isRead,
          );
          if (brandNew.length > 0) {
            const latest = brandNew[0];
            const action =
              NOTIFICATION_ACTION_TEXT[latest.type] ??
              NOTIFICATION_ACTION_TEXT.system;
            showToast({
              id: latest.id,
              title: latest.actor
                ? `${latest.actor.displayName} ${action}`
                : action,
              subtitle:
                brandNew.length > 1
                  ? `+${brandNew.length - 1} notifikasi baru lainnya`
                  : (latest.message ?? undefined),
              href: latest.postId ? `/post/${latest.postId}` : "/notifications",
            });
            window.dispatchEvent(new Event("notifications-changed"));
          }
        }

        for (const n of incoming) seenIdsRef.current.add(n.id);
        initializedRef.current = true;
      } catch {
        return;
      }
    };

    void poll(true);
    const interval = window.setInterval(() => {
      if (!document.hidden) void poll(false);
    }, 8000);

    const onVisibility = () => {
      if (!document.hidden) void poll(false);
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [isAuthRoute, toastEnabled, showToast]);

  if (isAuthRoute || !toast) return null;

  return (
    <div className="pointer-events-none fixed top-16 right-4 left-4 z-50 flex justify-end sm:left-auto">
      <div
        role="status"
        onClick={() => {
          const target = toast.href;
          setToast(null);
          router.push(target);
        }}
        className="glass-panel pointer-events-auto flex w-full max-w-sm cursor-pointer items-center gap-3 rounded-2xl border border-white/85 px-4 py-3 shadow-lg transition hover:bg-white/95"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#faf0f3] text-[#b85c7a]">
          <Bell className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-slate-900">
            {toast.title}
          </p>
          {toast.subtitle && (
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {toast.subtitle}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setToast(null);
          }}
          aria-label="Tutup notifikasi"
          className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-white/80 hover:text-slate-700"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}