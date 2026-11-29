"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, Settings, X } from "lucide-react";
import type { ConversationDto, UserCard } from "@/lib/types";
import { ChatListSkeleton } from "@/components/conversations/ChatSkeletons";
import { VibeNotesBar } from "@/components/conversations/VibeNotesBar";

type FilterTab = "all" | "unread" | "pinned";
type WhoCanMessage = "everyone" | "following" | "none";

const MESSAGE_OPTIONS: {
  value: WhoCanMessage;
  label: string;
  desc: string;
}[] = [
  {
    value: "everyone",
    label: "Semua orang",
    desc: "Siapa saja dapat mengirim pesan langsung kepadamu",
  },
  {
    value: "following",
    label: "Yang diikuti",
    desc: "Hanya akun yang kamu ikuti yang bisa memulai obrolan",
  },
  {
    value: "none",
    label: "Tidak ada",
    desc: "Tidak ada yang bisa mengirim permintaan pesan baru",
  },
];

function formatChatTime(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / 86_400_000);

  if (diffDays === 0) {
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (diffDays === 1) return "Kemarin";

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    ...(date.getFullYear() !== now.getFullYear()
      ? { year: "2-digit" as const }
      : {}),
  });
}

interface ChatSidebarProps {
  conversations: ConversationDto[];
  selectedId: string | null;
  loading: boolean;
  pinnedIds: string[];
  onSelectChat: (id: string) => void;
  onStartChat: (userId: string) => void;
  onCreateGroup: (name: string, memberIds: string[]) => Promise<boolean>;
  onTogglePin: (id: string) => void;
  onReplyNote: (conversationId: string, noteText: string) => void;
}

export function ChatSidebar({
  conversations,
  selectedId,
  loading,
  pinnedIds,
  onSelectChat,
  onStartChat,
  onCreateGroup,
  onTogglePin,
  onReplyNote,
}: ChatSidebarProps) {
  const [tab, setTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [foundUsers, setFoundUsers] = useState<UserCard[]>([]);
  const [searching, setSearching] = useState(false);

  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [groupResults, setGroupResults] = useState<UserCard[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<UserCard[]>([]);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupError, setGroupError] = useState<string | null>(null);

  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [whoCanMessage, setWhoCanMessage] = useState<WhoCanMessage>("everyone");
  const [loadingPrivacy, setLoadingPrivacy] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [privacyStatus, setPrivacyStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const query = search.trim();
    if (!query) {
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/conversations/users?q=${encodeURIComponent(query)}`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setFoundUsers(data.items ?? []);
        }
      } finally {
        if (active) {
          setSearching(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  useEffect(() => {
    if (!groupModalOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/conversations/users?q=${encodeURIComponent(groupSearch.trim())}`,
          { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = await res.json();
        if (active) setGroupResults(data.items ?? []);
      } catch {
        return;
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [groupModalOpen, groupSearch]);

  useEffect(() => {
    if (!privacyModalOpen) return;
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
        if (!controller.signal.aborted) setLoadingPrivacy(false);
      });

    return () => controller.abort();
  }, [privacyModalOpen]);

  const handleMessagePolicyChange = async (next: WhoCanMessage) => {
    if (savingPrivacy || next === whoCanMessage) return;
    const previous = whoCanMessage;
    setWhoCanMessage(next);
    setSavingPrivacy(true);
    setPrivacyStatus(null);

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
      setPrivacyStatus({ type: "success", text: "Tersimpan" });
    } catch (e) {
      setWhoCanMessage(previous);
      setPrivacyStatus({
        type: "error",
        text: e instanceof Error ? e.message : "Gagal menyimpan pengaturan.",
      });
    } finally {
      setSavingPrivacy(false);
    }
  };

  const totalUnread = conversations.reduce(
    (sum, chat) => sum + (chat.unreadCount || 0),
    0,
  );

  const filteredConversations = conversations
    .filter((chat) => {
      if (tab === "unread" && chat.unreadCount === 0) return false;
      if (tab === "pinned" && !pinnedIds.includes(chat.id)) return false;
      return true;
    })
    .sort((a, b) => {
      const aPinned = pinnedIds.includes(a.id);
      const bPinned = pinnedIds.includes(b.id);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return 0;
    });

  const handlePickUser = (userId: string) => {
    setSearch("");
    setFoundUsers([]);
    onStartChat(userId);
  };

  const toggleMember = (user: UserCard) => {
    setSelectedMembers((prev) =>
      prev.some((m) => m.id === user.id)
        ? prev.filter((m) => m.id !== user.id)
        : [...prev, user],
    );
  };

  const handleSubmitGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = groupName.trim();
    if (!trimmed || selectedMembers.length === 0) return;
    setCreatingGroup(true);
    setGroupError(null);
    const ok = await onCreateGroup(
      trimmed,
      selectedMembers.map((m) => m.id),
    );
    setCreatingGroup(false);
    if (ok) {
      setGroupModalOpen(false);
      setGroupName("");
      setGroupSearch("");
      setSelectedMembers([]);
    } else {
      setGroupError("Gagal membuat grup.");
    }
  };

  return (
    <aside
      className={`${
        selectedId ? "hidden md:flex" : "flex"
      } glass-panel w-full flex-col overflow-hidden rounded-2xl max-md:rounded-none max-md:border-0 max-md:shadow-none md:w-80 lg:w-96`}
    >
      <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <h1 className="text-base font-bold text-slate-900">Pesan</h1>
          {totalUnread > 0 && (
            <span className="rounded-full bg-[#b85c7a] px-2 py-0.5 text-[11px] font-semibold text-white">
              {totalUnread}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPrivacyStatus(null);
              setLoadingPrivacy(true);
              setPrivacyModalOpen(true);
            }}
            aria-label="Privasi pesan"
            title="Privasi pesan langsung"
            className="glass-chip flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-white/90 hover:text-[#9e4865] active:scale-[0.98]"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setGroupError(null);
              setGroupModalOpen(true);
            }}
            className="glass-chip inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#9e4865] transition hover:bg-white/90 hover:text-[#7f364e] active:scale-[0.98]"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <line x1="19" y1="8" x2="19" y2="14" />
              <line x1="22" y1="11" x2="16" y2="11" />
            </svg>
            <span>Grup</span>
          </button>
        </div>
      </div>

      <VibeNotesBar conversations={conversations} onReplyNote={onReplyNote} />

      <div className="border-b border-slate-200/70 px-3.5 pt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              const value = e.target.value;
              setSearch(value);
              if (!value.trim()) {
                setFoundUsers([]);
              }
            }}
            placeholder="Cari user untuk mulai chat..."
            className="w-full rounded-xl border border-slate-200/80 bg-slate-100/75 py-2 pr-8 pl-9 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-[#b85c7a]/60 focus:bg-white"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFoundUsers([]);
              }}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          )}
        </div>

        {search.trim().length > 0 ? (
          <div className="my-2.5 max-h-48 overflow-y-auto rounded-xl border border-slate-200/80 bg-white/95 p-1.5 shadow-sm backdrop-blur-md">
            {searching ? (
              <p className="px-3 py-2 text-xs text-slate-400">
                Mencari user...
              </p>
            ) : foundUsers.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400">
                User tidak ditemukan.
              </p>
            ) : (
              foundUsers.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handlePickUser(user.id)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-[#faf0f3]"
                >
                  {user.avatarUrl ? (
                    <Image
                      src={user.avatarUrl}
                      alt={user.displayName}
                      width={32}
                      height={32}
                      unoptimized
                      className="h-8 w-8 rounded-full object-cover ring-1 ring-slate-200/70"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#faf0f3] text-xs font-semibold text-[#b85c7a] ring-1 ring-[#b85c7a]/20">
                      {user.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {user.displayName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      @{user.username}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-[#b85c7a]">
                    Obrolan
                  </span>
                </button>
              ))
            )}
          </div>
        ) : (
          <div className="mt-2.5 flex gap-5 px-1">
            {(
              [
                { key: "all", label: "Semua" },
                { key: "unread", label: "Belum Dibaca" },
                { key: "pinned", label: "Disematkan" },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`border-b-2 pb-2 text-xs font-medium transition ${
                  tab === item.key
                    ? "border-[#b85c7a] font-semibold text-[#b85c7a]"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <button
          type="button"
          onClick={() => onSelectChat("self-notes")}
          className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
            selectedId === "self-notes"
              ? "bg-white/85 shadow-xs"
              : "hover:bg-white/60"
          }`}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#faf0f3] text-[#b85c7a] ring-1 ring-[#b85c7a]/20">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-slate-900">
                Catatan Pribadi
              </p>
              <span className="shrink-0 text-[11px] font-medium text-slate-400">
                Pribadi
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500">Draf Anda</p>
          </div>
        </button>

        {loading ? (
          <ChatListSkeleton />
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="glass-chip mb-3 flex h-10 w-10 items-center justify-center rounded-xl text-slate-400">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-700">
              {tab === "all"
                ? "Belum ada percakapan"
                : tab === "unread"
                  ? "Semua pesan sudah dibaca"
                  : "Belum ada obrolan disematkan"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Cari user di atas untuk mulai mengobrol.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {filteredConversations.map((chat) => {
              const isGroup = chat.type === "group";
              const name = isGroup
                ? chat.name || "Grup"
                : chat.nickname || chat.other?.displayName || "User";
              const isActive = chat.id === selectedId;
              const isPinned = pinnedIds.includes(chat.id);
              const lastTime = formatChatTime(chat.lastMessage?.createdAt);
              const hasUnread = chat.unreadCount > 0;

              return (
                <div
                  key={chat.id}
                  onClick={() => onSelectChat(chat.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      onSelectChat(chat.id);
                    }
                  }}
                  className={`group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                    isActive
                      ? "bg-white/85 shadow-xs"
                      : "hover:bg-white/60"
                  }`}
                >
                  {!isGroup && chat.other?.avatarUrl ? (
                    <Image
                      src={chat.other.avatarUrl}
                      alt={name}
                      width={40}
                      height={40}
                      unoptimized
                      className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-slate-200/70"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#faf0f3] text-sm font-semibold text-[#b85c7a] ring-1 ring-[#b85c7a]/20">
                      {name.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {name}
                        </p>
                        {isGroup && (
                          <span className="shrink-0 text-[11px] font-medium text-slate-400">
                            · Grup
                          </span>
                        )}
                        {isPinned && (
                          <svg
                            className="h-3 w-3 shrink-0 text-[#b85c7a]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <line x1="12" y1="17" x2="12" y2="22" />
                            <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" />
                          </svg>
                        )}
                      </div>

                      {lastTime && (
                        <span
                          className={`shrink-0 text-[11px] ${
                            hasUnread
                              ? "font-semibold text-[#b85c7a]"
                              : "font-normal text-slate-400"
                          }`}
                        >
                          {lastTime}
                        </span>
                      )}
                    </div>

                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p
                        className={`truncate text-xs ${
                          hasUnread
                            ? "font-medium text-slate-700"
                            : "text-slate-500"
                        }`}
                      >
                        {chat.lastMessage?.deletedAt
                          ? "Pesan telah dihapus"
                          : chat.lastMessage?.body ||
                            (chat.lastMessage?.imageUrl
                              ? "Mengirim gambar"
                              : "Mulai obrolan")}
                      </p>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onTogglePin(chat.id);
                          }}
                          title={isPinned ? "Lepas sematan" : "Sematkan obrolan"}
                          className={`rounded-md p-1 transition group-hover:opacity-100 hover:bg-white/80 ${
                            isPinned
                              ? "text-[#b85c7a] opacity-100"
                              : "text-slate-400 opacity-0 hover:text-slate-700"
                          }`}
                        >
                          <svg
                            className="h-3.5 w-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <line x1="12" y1="17" x2="12" y2="22" />
                            <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" />
                          </svg>
                        </button>
                        {hasUnread && (
                          <span className="rounded-full bg-[#b85c7a] px-2 py-0.5 text-[11px] font-semibold text-white">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Privasi Pesan Langsung */}
      {privacyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-md"
          onClick={() => !savingPrivacy && setPrivacyModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-white/90 bg-white/85 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] backdrop-blur-2xl backdrop-saturate-150"
          >
            <div className="flex items-center justify-between border-b border-white/70 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Privasi Pesan Langsung
                </h3>
                <p className="text-[11px] text-slate-500">
                  Siapa yang boleh mengirim pesan kepadamu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(false)}
                disabled={savingPrivacy}
                aria-label="Tutup"
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/80 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 p-5">
              {loadingPrivacy ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-14 animate-pulse rounded-2xl bg-slate-200/60"
                    />
                  ))}
                </div>
              ) : (
                MESSAGE_OPTIONS.map((opt) => {
                  const active = whoCanMessage === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={savingPrivacy}
                      onClick={() => void handleMessagePolicyChange(opt.value)}
                      className={`flex w-full items-start justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition disabled:opacity-60 ${
                        active
                          ? "border-[#b85c7a] bg-[#faf0f3]/90"
                          : "border-white/90 bg-white/70 hover:bg-white"
                      }`}
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-semibold ${
                            active ? "text-[#9e4865]" : "text-slate-800"
                          }`}
                        >
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {opt.desc}
                        </p>
                      </div>
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? "border-[#b85c7a] bg-[#b85c7a]"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        )}
                      </span>
                    </button>
                  );
                })
              )}

              <div className="flex items-center justify-between pt-2">
                <Link
                  href="/settings"
                  onClick={() => setPrivacyModalOpen(false)}
                  className="text-xs font-medium text-[#b85c7a] transition hover:text-[#9e4865]"
                >
                  Buka pengaturan lainnya →
                </Link>
                {privacyStatus && (
                  <span
                    className={`text-[11px] font-medium ${
                      privacyStatus.type === "success"
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    {privacyStatus.text}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Buat Grup */}
      {groupModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-md"
          onClick={() => !creatingGroup && setGroupModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitGroup}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-white/90 bg-white/85 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] backdrop-blur-2xl backdrop-saturate-150"
          >
            <div className="flex items-center justify-between border-b border-white/70 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">
                Buat Grup Baru
              </h3>
              <button
                type="button"
                onClick={() => setGroupModalOpen(false)}
                disabled={creatingGroup}
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/80 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 p-5">
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Nama grup..."
                maxLength={60}
                className="w-full rounded-xl border border-white/90 bg-white/75 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-[#b85c7a] focus:bg-white"
              />

              <input
                type="text"
                value={groupSearch}
                onChange={(e) => setGroupSearch(e.target.value)}
                placeholder="Cari anggota..."
                className="w-full rounded-xl border border-white/90 bg-white/70 px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-[#b85c7a] focus:bg-white"
              />

              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedMembers.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMember(m)}
                      className="rounded-full bg-[#faf0f3] px-2.5 py-1 text-[11px] font-medium text-[#9e4865]"
                    >
                      {m.displayName} ✕
                    </button>
                  ))}
                </div>
              )}

              <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-white/80 bg-white/65 p-1.5">
                {groupResults.length === 0 ? (
                  <p className="px-2 py-3 text-center text-xs text-slate-400">
                    User tidak ditemukan.
                  </p>
                ) : (
                  groupResults.map((user) => {
                    const picked = selectedMembers.some(
                      (m) => m.id === user.id,
                    );
                    return (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => toggleMember(user)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                          picked
                            ? "bg-[#faf0f3] text-[#9e4865]"
                            : "hover:bg-white/85"
                        }`}
                      >
                        <span className="truncate font-medium">
                          {user.displayName}{" "}
                          <span className="text-slate-400">
                            @{user.username}
                          </span>
                        </span>
                        <span className="text-[11px] font-semibold">
                          {picked ? "✓" : "+"}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {groupError && (
                <p className="text-xs text-rose-600">{groupError}</p>
              )}

              <button
                type="submit"
                disabled={
                  creatingGroup ||
                  !groupName.trim() ||
                  selectedMembers.length === 0
                }
                className="w-full rounded-full bg-[#b85c7a] py-2.5 text-xs font-semibold text-white transition hover:bg-[#9e4865] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creatingGroup ? "Membuat..." : "Buat Grup"}
              </button>
            </div>
          </form>
        </div>
      )}
    </aside>
  );
}