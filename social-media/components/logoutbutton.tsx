"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="px-5 py-3">
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 transition hover:text-rose-700 disabled:opacity-50"
      >
        <LogOut className="h-3.5 w-3.5" />
        <span>{loading ? "Keluar..." : "Keluar"}</span>
      </button>
    </div>
  );
}