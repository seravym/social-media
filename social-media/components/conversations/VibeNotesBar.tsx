"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  MessageCircle,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { ConversationDto } from "@/lib/types";

interface StatusItem {
  id: string;
  userId: string;
  text: string;
  imageUrl: string | null;
  createdAt: string;
  expiresAt: string;
  user: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
  };
}

interface VibeNotesBarProps {
  conversations: ConversationDto[];
  onReplyNote: (conversationId: string, noteText: string) => void;
}

function formatTimeAgo(iso: string) {
  const diffMin = Math.max(
    1,
    Math.floor((Date.now() - new Date(iso).getTime()) / 60_000),
  );
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  return `${diffHour} jam lalu`;
}

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("File gambar tidak valid."));
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Gagal memproses gambar."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function VibeNotesBar({
  conversations,
  onReplyNote,
}: VibeNotesBarProps) {
  const [statuses, setStatuses] = useState<StatusItem[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [viewerUserId, setViewerUserId] = useState<string | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewerNotice, setViewerNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const conversationCount = conversations.length;

  const loadStatuses = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations/status", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        currentUserId?: string;
        items?: StatusItem[];
      };
      setCurrentUserId(data.currentUserId ?? "");
      setStatuses(data.items ?? []);
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchInitial() {
      try {
        const res = await fetch("/api/conversations/status", {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          currentUserId?: string;
          items?: StatusItem[];
        };
        if (!active) return;
        setCurrentUserId(data.currentUserId ?? "");
        setStatuses(data.items ?? []);
      } catch {
        return;
      }
    }

    void fetchInitial();
    return () => {
      active = false;
    };
  }, [conversationCount]);

  const myStatuses = useMemo(
    () =>
      statuses
        .filter((s) => s.userId === currentUserId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [statuses, currentUserId],
  );

  const otherGroups = useMemo(() => {
    const map = new Map<string, StatusItem[]>();
    for (const item of statuses) {
      if (item.userId === currentUserId) continue;
      const list = map.get(item.userId) ?? [];
      list.push(item);
      map.set(item.userId, list);
    }
    return Array.from(map.values()).map((list) =>
      list.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    );
  }, [statuses, currentUserId]);

  const activeSlides = useMemo(() => {
    if (!viewerUserId) return [];
    if (viewerUserId === currentUserId) return myStatuses;
    return otherGroups.find((g) => g[0]?.userId === viewerUserId) ?? [];
  }, [viewerUserId, currentUserId, myStatuses, otherGroups]);

  const safeSlideIndex =
    activeSlides.length > 0
      ? Math.min(slideIndex, activeSlides.length - 1)
      : 0;

  const currentSlide =
    activeSlides.length > 0 ? activeSlides[safeSlideIndex] : null;

  const closeViewer = useCallback(() => {
    setViewerUserId(null);
    setConfirmDelete(false);
    setViewerNotice(null);
  }, []);

  const goPrevSlide = useCallback(() => {
    setConfirmDelete(false);
    setViewerNotice(null);
    setSlideIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNextSlide = useCallback(() => {
    setConfirmDelete(false);
    setViewerNotice(null);
    setSlideIndex((i) => Math.min(activeSlides.length - 1, i + 1));
  }, [activeSlides.length]);

  useEffect(() => {
    if (!viewerUserId || activeSlides.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeViewer();
      } else if (e.key === "ArrowLeft") {
        goPrevSlide();
      } else if (e.key === "ArrowRight") {
        goNextSlide();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewerUserId, activeSlides.length, closeViewer, goPrevSlide, goNextSlide]);

  const openViewerForUser = (userId: string) => {
    setViewerNotice(null);
    setConfirmDelete(false);
    setSlideIndex(0);
    setViewerUserId(userId);
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5_000_000) {
      setError("Ukuran foto maksimal 5 MB.");
      return;
    }
    try {
      const compressed = await compressImage(file);
      setImagePreview(compressed);
      setError(null);
    } catch {
      setError("Gagal memproses foto.");
    }
  };

  const handleCreateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !imagePreview) {
      setError("Tulis teks atau unggah foto terlebih dahulu.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/conversations/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          imageUrl: imagePreview,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(data?.error ?? "Gagal membagikan status.");
        return;
      }
      setText("");
      setImagePreview(null);
      setComposerOpen(false);
      await loadStatuses();
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStatus = async (id: string) => {
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/conversations/status?id=${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        const remainingCount = activeSlides.length - 1;
        await loadStatuses();
        setConfirmDelete(false);
        if (remainingCount <= 0) {
          setViewerUserId(null);
          setSlideIndex(0);
        } else {
          setSlideIndex((prev) => Math.min(prev, remainingCount - 1));
        }
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleReplyToStatus = (status: StatusItem) => {
    const matchingChat = conversations.find(
      (c) => c.type !== "group" && c.other?.id === status.userId,
    );
    if (!matchingChat) {
      setViewerNotice(
        "Mulai obrolan dulu lewat kolom cari user untuk membalas status ini.",
      );
      return;
    }
    const preview = status.text || "Foto status";
    onReplyNote(matchingChat.id, preview);
    closeViewer();
  };

  const latestMyStatus =
    myStatuses.length > 0 ? myStatuses[myStatuses.length - 1] : null;
  const myInitial =
    latestMyStatus?.user.displayName.charAt(0).toUpperCase() || "S";

  const hasPrev = safeSlideIndex > 0;
  const hasNext = safeSlideIndex < activeSlides.length - 1;

  return (
    <>
      <div className="border-b border-white/70 px-3 py-2.5">
        <div className="flex items-start gap-3 overflow-x-auto pb-1">
          <div className="flex shrink-0 flex-col items-center">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  if (myStatuses.length > 0 && currentUserId) {
                    openViewerForUser(currentUserId);
                  } else {
                    setError(null);
                    setComposerOpen(true);
                  }
                }}
                className={`flex h-12 w-12 items-center justify-center overflow-hidden rounded-full transition ${
                  latestMyStatus
                    ? "border-2 border-[#b85c7a] bg-white/80 p-0.5 shadow-2xs"
                    : "border border-dashed border-[#b85c7a]/55 bg-white/65 text-[#b85c7a] hover:border-[#b85c7a] hover:bg-white/85"
                }`}
              >
                {latestMyStatus?.imageUrl ? (
                  <Image
                    src={latestMyStatus.imageUrl}
                    alt="Statusmu"
                    width={44}
                    height={44}
                    unoptimized
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : latestMyStatus?.user.avatarUrl ? (
                  <Image
                    src={latestMyStatus.user.avatarUrl}
                    alt="Statusmu"
                    width={44}
                    height={44}
                    unoptimized
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : latestMyStatus ? (
                  <span className="flex h-full w-full items-center justify-center rounded-full bg-[#faf0f3] text-sm font-bold text-[#9e4865]">
                    {myInitial}
                  </span>
                ) : (
                  <Plus className="h-4 w-4 stroke-[2.2]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setComposerOpen(true);
                }}
                aria-label="Buat status baru"
                title="Buat status baru"
                className="absolute right-0 bottom-0 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#b85c7a] text-white transition hover:bg-[#9e4865]"
              >
                <Plus className="h-2.5 w-2.5 stroke-[2.5]" />
              </button>
            </div>

            <span className="mt-1 max-w-16 truncate text-[11px] font-medium text-slate-700">
              {myStatuses.length > 1
                ? `Status (${myStatuses.length})`
                : "Statusmu"}
            </span>
          </div>

          {otherGroups.map((group) => {
            const latest = group[group.length - 1];
            return (
              <button
                key={latest.userId}
                type="button"
                onClick={() => openViewerForUser(latest.userId)}
                className="group flex shrink-0 flex-col items-center"
              >
                <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-[#b85c7a] bg-white/80 p-0.5 shadow-2xs transition group-hover:scale-105">
                  {latest.imageUrl ? (
                    <Image
                      src={latest.imageUrl}
                      alt={latest.user.displayName}
                      width={44}
                      height={44}
                      unoptimized
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : latest.user.avatarUrl ? (
                    <Image
                      src={latest.user.avatarUrl}
                      alt={latest.user.displayName}
                      width={44}
                      height={44}
                      unoptimized
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-[#faf0f3] text-sm font-bold text-[#b85c7a]">
                      {latest.user.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <span className="mt-1 max-w-16 truncate text-[11px] text-slate-600">
                  {group.length > 1
                    ? `${latest.user.displayName} (${group.length})`
                    : latest.user.displayName}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Modal Buat Status */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-md"
          onClick={() => !saving && setComposerOpen(false)}
        >
          <form
            onSubmit={handleCreateStatus}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-white/90 bg-white/85 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] backdrop-blur-2xl backdrop-saturate-150"
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">
                  Buat Status
                </h3>
                <p className="text-[11px] text-neutral-500">
                  Aktif selama 24 jam
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                disabled={saving}
                aria-label="Tutup"
                className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 transition hover:bg-white/80 hover:text-neutral-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 px-5 pb-5">
              {imagePreview && (
                <div className="relative overflow-hidden rounded-2xl bg-white/60 ring-1 ring-black/5">
                  <Image
                    src={imagePreview}
                    alt="Pratinjau status"
                    width={360}
                    height={260}
                    unoptimized
                    className="max-h-60 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImagePreview(null)}
                    aria-label="Hapus foto"
                    className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-neutral-950/65 text-white backdrop-blur-xs transition hover:bg-neutral-950/85"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                maxLength={200}
                placeholder="Ceritakan sesuatu atau tambahkan keterangan..."
                className="w-full resize-none rounded-2xl border border-white/90 bg-white/75 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none transition focus:border-[#b85c7a] focus:bg-white"
              />

              <div className="flex items-center justify-between">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handlePickPhoto(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/80 px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-2xs transition hover:border-[#b85c7a]/40 hover:bg-[#fdf6f8] hover:text-[#9e4865]"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  {imagePreview ? "Ganti Foto" : "Tambah Foto"}
                </button>
                <span className="text-[11px] tabular-nums text-neutral-500">
                  {text.length}/200
                </span>
              </div>

              {error && <p className="text-xs text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={saving || (!text.trim() && !imagePreview)}
                className="w-full rounded-full bg-[#b85c7a] py-2.5 text-xs font-semibold text-white transition hover:bg-[#9e4865] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {saving ? "Membagikan..." : "Bagikan Status"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Story Viewer */}
      {viewerUserId && currentSlide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-md"
          onClick={closeViewer}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-[390px] items-center justify-center"
          >
            {/* Panah Kiri */}
            {activeSlides.length > 1 && (
              <button
                type="button"
                disabled={!hasPrev}
                onClick={goPrevSlide}
                aria-label="Status sebelumnya"
                className="absolute top-1/2 left-2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/90 bg-white/85 text-neutral-800 shadow-lg backdrop-blur-xl transition hover:scale-105 hover:bg-white disabled:pointer-events-none disabled:opacity-0 sm:-left-14 sm:h-10 sm:w-10"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {/* Kartu Story */}
            <div className="flex w-full flex-col overflow-hidden rounded-3xl border border-white/90 bg-white/85 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] backdrop-blur-2xl backdrop-saturate-150">
              {/* Progress Bar */}
              {activeSlides.length > 1 && (
                <div className="flex gap-1.5 px-4 pt-3.5">
                  {activeSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setConfirmDelete(false);
                        setViewerNotice(null);
                        setSlideIndex(idx);
                      }}
                      aria-label={`Status ke-${idx + 1}`}
                      className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-900/10"
                    >
                      <span
                        className={`block h-full rounded-full transition-all duration-300 ${
                          idx < safeSlideIndex
                            ? "w-full bg-[#b85c7a]/55"
                            : idx === safeSlideIndex
                              ? "w-full bg-[#b85c7a]"
                              : "w-0 bg-transparent"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Header */}
              <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#faf0f3] text-xs font-semibold text-[#9e4865] ring-1 ring-[#b85c7a]/20">
                    {currentSlide.user.avatarUrl ? (
                      <Image
                        src={currentSlide.user.avatarUrl}
                        alt={currentSlide.user.displayName}
                        width={36}
                        height={36}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      currentSlide.user.displayName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-neutral-900">
                        {currentSlide.user.displayName}
                      </p>
                      {activeSlides.length > 1 && (
                        <span className="shrink-0 text-[11px] tabular-nums text-neutral-500">
                          {safeSlideIndex + 1}/{activeSlides.length}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      {formatTimeAgo(currentSlide.createdAt)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeViewer}
                  aria-label="Tutup status"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-white/80 hover:text-neutral-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Konten Media / Teks */}
              <div className="px-3 pb-3">
                {currentSlide.imageUrl ? (
                  <div className="overflow-hidden rounded-2xl bg-white/60 ring-1 ring-black/5">
                    <Image
                      src={currentSlide.imageUrl}
                      alt="Foto status"
                      width={420}
                      height={420}
                      unoptimized
                      className="max-h-[420px] w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex min-h-60 items-center justify-center rounded-2xl bg-gradient-to-br from-[#fdf6f8]/90 to-[#f4e4ea]/90 px-6 py-10 ring-1 ring-[#b85c7a]/10">
                    <p className="text-center text-base leading-relaxed font-medium text-neutral-800">
                      {currentSlide.text}
                    </p>
                  </div>
                )}

                {currentSlide.imageUrl && currentSlide.text && (
                  <p className="mt-3 px-1.5 text-center text-sm leading-relaxed text-neutral-800">
                    {currentSlide.text}
                  </p>
                )}

                {viewerNotice && (
                  <p className="mt-2.5 rounded-xl bg-[#fdf6f8]/90 px-3 py-2 text-center text-xs font-medium text-[#9e4865]">
                    {viewerNotice}
                  </p>
                )}
              </div>

              {/* Footer Aksi */}
              <div className="flex items-center justify-between gap-2 px-4 pt-1 pb-4">
                {currentSlide.userId === currentUserId ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        closeViewer();
                        setError(null);
                        setComposerOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#fdf6f8] px-3.5 py-1.5 text-xs font-medium text-[#9e4865] transition hover:bg-[#f6e5ec]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah
                    </button>

                    {confirmDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => setConfirmDelete(false)}
                          className="rounded-full px-3 py-1.5 text-xs font-medium text-neutral-500 transition hover:bg-white/80"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() =>
                            void handleDeleteStatus(currentSlide.id)
                          }
                          className="rounded-full bg-[#b85c7a] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#9e4865] disabled:opacity-50"
                        >
                          {deleting ? "Menghapus..." : "Ya, Hapus"}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        aria-label="Hapus status"
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-neutral-500 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleReplyToStatus(currentSlide)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#b85c7a] py-2.5 text-xs font-semibold text-white transition hover:bg-[#9e4865]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Balas di Chat
                  </button>
                )}
              </div>
            </div>

            {/* Panah Kanan */}
            {activeSlides.length > 1 && (
              <button
                type="button"
                disabled={!hasNext}
                onClick={goNextSlide}
                aria-label="Status berikutnya"
                className="absolute top-1/2 right-2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/90 bg-white/85 text-neutral-800 shadow-lg backdrop-blur-xl transition hover:scale-105 hover:bg-white disabled:pointer-events-none disabled:opacity-0 sm:-right-14 sm:h-10 sm:w-10"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}