"use client";
import "./profile.css";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

type ProfilePost = {
  id: string;
  content: string;
  views: number;
  _count: {
    comments: number;
    likes: number;
  };
};

type ProfileReply = {
  id: string;
  postId: string;
  content: string;
  createdAt?: string;
  post?: {
    id: string;
    content?: string;
    author?: {
      name?: string | null;
      username?: string;
    };
  };
};

type MediaTransform = {
  x: number;
  y: number;
  scale: number;
};

const DEFAULT_TRANSFORM: MediaTransform = { x: 0, y: 0, scale: 1 };

function toTransformStyle(
  t: MediaTransform,
  extra?: React.CSSProperties
): React.CSSProperties {
  return {
    transform: `translate(${t.x}px, ${t.y}px) scale(${t.scale})`,
    transformOrigin: "center center",
    ...extra,
  };
}

function CropGridOverlay({ circular = false }: { circular?: boolean }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 2,
        borderRadius: circular ? "50%" : undefined,
        backgroundImage: `
          linear-gradient(to right, rgba(255, 255, 255, 0.45) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(255, 255, 255, 0.45) 1px, transparent 1px)
        `,
        backgroundSize: "33.333% 33.333%",
        boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.25)",
      }}
    />
  );
}

function PostActionBar({
  postKey,
  commentsCount,
  likesCount,
  viewsText,
  liked,
  saved,
  onToggleLike,
  onToggleSave,
  onOpenReply,
}: {
  postKey: string;
  commentsCount: number | string;
  likesCount: number | string;
  viewsText: number | string;
  liked: boolean;
  saved: boolean;
  onToggleLike: (key: string) => void;
  onToggleSave: (key: string) => void;
  onOpenReply: (key: string) => void;
}) {
  return (
    <div className="post-actions">
      <button
        type="button"
        onClick={() => onOpenReply(postKey)}
        className="post-action-btn"
        aria-label="Komentar"
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
        <span>{commentsCount}</span>
      </button>

      <button
        type="button"
        onClick={() => onToggleLike(postKey)}
        className={`post-action-btn ${liked ? "is-liked" : ""}`}
        aria-label="Suka"
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill={liked ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        <span>{likesCount}</span>
      </button>

      <button type="button" className="post-action-btn" aria-label="Tayangan">
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M6 20v-6" />
          <path d="M12 20V10" />
          <path d="M18 20V4" />
        </svg>
        <span>{viewsText}</span>
      </button>

      <button
        type="button"
        onClick={() => onToggleSave(postKey)}
        className={`post-action-btn ${saved ? "is-saved" : ""}`}
        aria-label="Simpan"
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill={saved ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
        {saved && <span className="saved-label">Saved</span>}
      </button>
    </div>
  );
}

export function ProfileContent({ initialId }: { initialId?: string }) {
  const params = useParams<{ id: string }>();
  const userId = initialId || params?.id || "";

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"posts" | "replies" | "likes">(
    "posts"
  );

  const [displayName, setDisplayName] = useState("Nama Akun");
  const [username, setUsername] = useState("@username");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("/juhoon.jpg");
  const [bannerUrl, setBannerUrl] = useState("/banner.jpg");
  const [bannerTransform, setBannerTransform] =
    useState<MediaTransform>(DEFAULT_TRANSFORM);
  const [avatarTransform, setAvatarTransform] =
    useState<MediaTransform>(DEFAULT_TRANSFORM);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [joinedYear, setJoinedYear] = useState("2026");
  const [posts, setPosts] = useState<ProfilePost[]>([]);
  const [replies, setReplies] = useState<ProfileReply[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [savedPostIds, setSavedPostIds] = useState<Record<string, boolean>>({});
  const [bookmarkNotice, setBookmarkNotice] = useState("");
  const [shareNotice, setShareNotice] = useState("");

  const [replyingPostId, setReplyingPostId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState("");

  const [newPostContent, setNewPostContent] = useState("");
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postError, setPostError] = useState("");

  const [draftName, setDraftName] = useState(displayName);
  const [draftUsername, setDraftUsername] = useState(username);
  const [draftBio, setDraftBio] = useState(bio);
  const [draftAvatar, setDraftAvatar] = useState("/juhoon.jpg");
  const [draftBanner, setDraftBanner] = useState("/banner.jpg");
  const [draftBannerTransform, setDraftBannerTransform] =
    useState<MediaTransform>(DEFAULT_TRANSFORM);
  const [draftAvatarTransform, setDraftAvatarTransform] =
    useState<MediaTransform>(DEFAULT_TRANSFORM);
  const [saveError, setSaveError] = useState("");

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const dragStateRef = useRef<{
    target: "banner" | "avatar" | null;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    target: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  useEffect(() => {
    if (!userId) return;

    fetch(`/api/profile/${userId}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const cleanUname = String(data.username || "username").replace(
          /^@+/,
          ""
        );
        setDisplayName(data.name || "Nama Akun");
        setUsername(`@${cleanUname}`);
        setBio(data.bio || "");
        if (data.avatarUrl) {
          setAvatarUrl(data.avatarUrl);
        }
        setFollowersCount(data._count?.followers ?? 0);
        setFollowingCount(data._count?.following ?? 0);
        if (data.createdAt) {
          setJoinedYear(String(new Date(data.createdAt).getFullYear()));
        }
        if (Array.isArray(data.posts)) {
          setPosts(data.posts);
        }
        if (Array.isArray(data.replies)) {
          setReplies(data.replies);
        } else if (Array.isArray(data.postComments)) {
          setReplies(data.postComments);
        }
      })
      .catch(() => undefined);

    fetch("/api/bookmarks", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const items = Array.isArray(data)
          ? data
          : Array.isArray(data?.bookmarks)
          ? data.bookmarks
          : Array.isArray(data?.data)
          ? data.data
          : [];
        const initialMap: Record<string, boolean> = {};
        for (const item of items) {
          const pid = item?.postId || item?.post?.id || item?.id;
          if (pid) initialMap[String(pid)] = true;
        }
        if (Object.keys(initialMap).length > 0) {
          setSavedPostIds((prev) => ({ ...prev, ...initialMap }));
        }
      })
      .catch(() => undefined);
  }, [userId]);

  const handleOpenReply = (postKey: string) => {
    setReplyError("");
    if (replyingPostId === postKey) {
      setReplyingPostId(null);
      setReplyText("");
      return;
    }
    setReplyingPostId(postKey);
    setReplyText("");
  };

  const handleSubmitReply = async (postId: string) => {
    const trimmed = replyText.trim();
    if (!trimmed || submittingReply) return;

    setSubmittingReply(true);
    setReplyError("");

    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed, postId }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setReplyError(data?.error || "Gagal mengirim balasan");
        return;
      }

      const created = data?.comment ?? data?.reply ?? data;
      const targetPost = posts.find((p) => p.id === postId);
      const fallbackId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? `reply-${crypto.randomUUID()}`
          : `reply-${postId}-${trimmed.length}`;

      const mappedReply: ProfileReply = {
        id: created?.id || fallbackId,
        postId,
        content: created?.content ?? trimmed,
        createdAt: created?.createdAt || "Baru saja",
        post: {
          id: postId,
          content: targetPost?.content,
          author: {
            name: displayName,
            username: username.replace(/^@+/, ""),
          },
        },
      };

      setReplies((prev) => [mappedReply, ...prev]);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                _count: {
                  ...p._count,
                  comments: (p._count?.comments ?? 0) + 1,
                },
              }
            : p
        )
      );

      setReplyText("");
      setReplyingPostId(null);
    } catch {
      setReplyError("Gagal terhubung ke server balasan");
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleShareProfile = async () => {
    if (typeof window === "undefined") return;

    const cleanHandle = username.replace(/^@+/, "");
    const shareUrl = userId
      ? `${window.location.origin}/profile/${userId}`
      : window.location.href;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const tempInput = document.createElement("input");
        tempInput.value = shareUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }
      setShareNotice(
        `Link profil ${cleanHandle ? `@${cleanHandle}` : ""} disalin!`
      );
    } catch {
      setShareNotice(shareUrl);
    }

    window.setTimeout(() => {
      setShareNotice("");
    }, 2500);
  };

  const submitSidebarPost = async () => {
    const trimmed = newPostContent.trim();
    if (!trimmed || submittingPost) return;

    setSubmittingPost(true);
    setPostError("");

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setPostError(data?.error || "Gagal membuat postingan");
        return;
      }

      const created = data?.post ?? data;
      const fallbackPostId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? `post-${crypto.randomUUID()}`
          : `post-${trimmed.length}`;

      const mappedPost: ProfilePost = {
        id: created?.id || fallbackPostId,
        content: created?.content ?? trimmed,
        views: created?.views ?? 0,
        _count: {
          comments: created?._count?.comments ?? created?.repliesCount ?? 0,
          likes: created?._count?.likes ?? created?.likesCount ?? 0,
        },
      };

      setPosts((prev) => [mappedPost, ...prev]);
      setNewPostContent("");
      setActiveTab("posts");
    } catch {
      setPostError("Gagal mengirim postingan");
    } finally {
      setSubmittingPost(false);
    }
  };

  const updateLikesCountInState = (postKey: string, delta: number) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postKey
          ? {
              ...p,
              _count: {
                ...p._count,
                likes: Math.max(0, (p._count?.likes ?? 0) + delta),
              },
            }
          : p
      )
    );
  };

  const toggleLikePost = async (postKey: string) => {
    const prevLiked = Boolean(likedPostIds[postKey]);
    const nextLiked = !prevLiked;

    setLikedPostIds((prev) => ({ ...prev, [postKey]: nextLiked }));
    updateLikesCountInState(postKey, nextLiked ? 1 : -1);

    try {
      const res = await fetch(`/api/posts/${postKey}/like`, {
        method: "POST",
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setLikedPostIds((prev) => ({ ...prev, [postKey]: prevLiked }));
        updateLikesCountInState(postKey, prevLiked ? 1 : -1);
        return;
      }

      if (typeof data?.liked === "boolean" && data.liked !== nextLiked) {
        setLikedPostIds((prev) => ({ ...prev, [postKey]: data.liked }));
        updateLikesCountInState(postKey, data.liked ? 1 : -1);
      }
    } catch {
      setLikedPostIds((prev) => ({ ...prev, [postKey]: prevLiked }));
      updateLikesCountInState(postKey, prevLiked ? 1 : -1);
    }
  };

  const toggleSavePost = async (postKey: string) => {
    const prevSaved = Boolean(savedPostIds[postKey]);
    setBookmarkNotice("");

    setSavedPostIds((prev) => ({
      ...prev,
      [postKey]: !prevSaved,
    }));

    try {
      const response = await fetch("/api/bookmarks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          postId: postKey,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setSavedPostIds((prev) => ({
          ...prev,
          [postKey]: prevSaved,
        }));
        setBookmarkNotice(
          result?.error ||
            result?.message ||
            "Postingan belum terdaftar di database untuk di-bookmark."
        );
        return;
      }

      const payload = result?.data ?? result;
      if (typeof payload?.bookmarked === "boolean") {
        setSavedPostIds((prev) => ({ ...prev, [postKey]: payload.bookmarked }));
      } else if (typeof payload?.isBookmarked === "boolean") {
        setSavedPostIds((prev) => ({ ...prev, [postKey]: payload.isBookmarked }));
      } else if (typeof payload?.saved === "boolean") {
        setSavedPostIds((prev) => ({ ...prev, [postKey]: payload.saved }));
      }
    } catch {
      setSavedPostIds((prev) => ({
        ...prev,
        [postKey]: prevSaved,
      }));
      setBookmarkNotice("Gagal terhubung ke server bookmark.");
    }
  };

  const handlePickImage = (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void,
    onResetTransform: () => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onLoaded(reader.result);
        onResetTransform();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const startDrag = (
    target: "banner" | "avatar",
    e: React.PointerEvent<HTMLElement>
  ) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);

    const current =
      target === "banner" ? draftBannerTransform : draftAvatarTransform;
    dragStateRef.current = {
      target,
      startX: e.clientX,
      startY: e.clientY,
      originX: current.x,
      originY: current.y,
    };
  };

  const moveDrag = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    if (!drag.target) return;

    const nextX = Math.round(drag.originX + (e.clientX - drag.startX));
    const nextY = Math.round(drag.originY + (e.clientY - drag.startY));

    if (drag.target === "banner") {
      setDraftBannerTransform((prev) => ({ ...prev, x: nextX, y: nextY }));
    } else {
      setDraftAvatarTransform((prev) => ({ ...prev, x: nextX, y: nextY }));
    }
  };

  const endDrag = () => {
    dragStateRef.current.target = null;
  };

  const handleWheelZoom = (
    target: "banner" | "avatar",
    e: React.WheelEvent<HTMLElement>
  ) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;

    if (target === "banner") {
      setDraftBannerTransform((prev) => ({
        ...prev,
        scale: Math.max(0.5, Number((prev.scale + delta).toFixed(2))),
      }));
    } else {
      setDraftAvatarTransform((prev) => ({
        ...prev,
        scale: Math.max(0.5, Number((prev.scale + delta).toFixed(2))),
      }));
    }
  };

  const openEditModal = () => {
    setDraftName(displayName);
    setDraftUsername(username);
    setDraftBio(bio);
    setDraftAvatar(avatarUrl);
    setDraftBanner(bannerUrl);
    setDraftBannerTransform(bannerTransform);
    setDraftAvatarTransform(avatarTransform);
    setSaveError("");
    setIsEditOpen(true);
  };

  const handleSave = async () => {
    const cleanName = draftName.trim() || "Nama Akun";
    const plainUsername = draftUsername
      .replace(/^@+/, "")
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 15);
    const cleanBio = draftBio.slice(0, 35);

    if (!userId) return;
    setSaveError("");

    const res = await fetch(`/api/profile/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: cleanName,
        username: plainUsername,
        bio: cleanBio,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => null);
      setSaveError(err?.error || "Gagal menyimpan profil");
      return;
    }

    const updated = await res.json().catch(() => null);
    const savedUname = String(updated?.username || plainUsername).replace(
      /^@+/,
      ""
    );

    setDisplayName(updated?.name || cleanName);
    setUsername(`@${savedUname}`);
    setBio(updated?.bio ?? cleanBio);
    setAvatarUrl(draftAvatar);
    setBannerUrl(draftBanner);
    setBannerTransform(draftBannerTransform);
    setAvatarTransform(draftAvatarTransform);
    setIsEditOpen(false);
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = e.target.value
      .toLowerCase()
      .replace(/^@+/, "")
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 15);

    setDraftUsername(sanitized ? `@${sanitized}` : "");
  };

  const visiblePosts =
    activeTab === "likes"
      ? posts.filter((p) => Boolean(likedPostIds[p.id]))
      : posts;

  return (
    <div className="profile-layout">
      <main className="profile-page">
        <section className="profile-banner">
          <img
            src={bannerUrl}
            alt="banner tercinta"
            className="banner-img"
            style={toTransformStyle(bannerTransform)}
          />
        </section>

        <section className="profile-information">
          <div className="profile-top-row">
            <div className="profile-picture" style={{ overflow: "hidden" }}>
              <img
                src={avatarUrl}
                alt="Ma juhoon Profile"
                className="avatar-img"
                style={toTransformStyle(avatarTransform)}
              />
            </div>

            <div className="profile-stats">
              <div>
                <strong>{followersCount}</strong>
                <span>Followers</span>
              </div>
              <div>
                <strong>{followingCount}</strong>
                <span>Following</span>
              </div>
            </div>

            <div className="profile-actions">
              <button type="button" onClick={openEditModal}>
                Edit Profile
              </button>
              <button type="button" onClick={handleShareProfile}>
                Share
              </button>
              {shareNotice && (
                <span
                  style={{
                    fontSize: "12px",
                    color: "#5b2733",
                    fontWeight: 600,
                    textAlign: "right",
                  }}
                >
                  {shareNotice}
                </span>
              )}
            </div>
          </div>

          <div className="profile-details">
            <h2>{displayName}</h2>
            <p className="profile-handle">{username}</p>
            {bio && <p className="profile-bio">{bio}</p>}
            <p className="profile-joined">bergabung sejak {joinedYear}</p>
          </div>
        </section>

        <section className="profile-navigation">
          <div
            className={activeTab === "posts" ? "active" : ""}
            onClick={() => setActiveTab("posts")}
          >
            Posts
          </div>
          <div
            className={activeTab === "replies" ? "active" : ""}
            onClick={() => setActiveTab("replies")}
          >
            Replies
          </div>
          <div
            className={activeTab === "likes" ? "active" : ""}
            onClick={() => setActiveTab("likes")}
          >
            Likes
          </div>
        </section>

        {bookmarkNotice && (
          <p
            style={{
              color: "#e11d48",
              fontSize: "12px",
              padding: "6px 16px 0",
              margin: 0,
            }}
          >
            {bookmarkNotice}
          </p>
        )}

        {activeTab === "replies" ? (
          replies.length > 0 ? (
            replies.map((reply) => {
              const targetHandle = reply.post?.author?.username
                ? `@${reply.post.author.username.replace(/^@+/, "")}`
                : "";

              return (
                <section className="profile-posts" key={reply.id}>
                  <div className="post-item">
                    <div className="post-header-row">
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: "50%",
                          overflow: "hidden",
                          flexShrink: 0,
                          border: "2px solid #7c3849",
                        }}
                      >
                        <img
                          src={avatarUrl}
                          alt="Foto Profil"
                          className="post-avatar"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                      </div>
                      <div className="post-author-meta">
                        <strong className="post-display-name">
                          {displayName}
                        </strong>
                        <span className="post-username">{username}</span>
                      </div>
                    </div>

                    <div className="post-body">
                      {reply.post?.content && (
                        <p
                          style={{
                            fontSize: "12px",
                            opacity: 0.75,
                            marginBottom: "6px",
                          }}
                        >
                          Membalas {targetHandle}: &ldquo;{reply.post.content}
                          &rdquo;
                        </p>
                      )}
                      <p>{reply.content}</p>
                    </div>
                  </div>
                </section>
              );
            })
          ) : (
            <section className="profile-posts">
              <div className="post-item">
                <div className="post-body" style={{ marginTop: 0 }}>
                  Belum ada balasan.
                </div>
              </div>
            </section>
          )
        ) : visiblePosts.length > 0 ? (
          visiblePosts.map((post) => {
            const displayLikes = post._count?.likes ?? 0;
            const isReplyingThisPost = replyingPostId === post.id;

            return (
              <section className="profile-posts" key={post.id}>
                <div className="post-item">
                  <div className="post-header-row">
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "50%",
                        overflow: "hidden",
                        flexShrink: 0,
                        border: "2px solid #7c3849",
                      }}
                    >
                      <img
                        src={avatarUrl}
                        alt="Foto Profil"
                        className="post-avatar"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                    </div>
                    <div className="post-author-meta">
                      <strong className="post-display-name">
                        {displayName}
                      </strong>
                      <span className="post-username">{username}</span>
                    </div>
                  </div>

                  <div className="post-body">
                    <p>{post.content}</p>
                    <PostActionBar
                      postKey={post.id}
                      commentsCount={post._count?.comments ?? 0}
                      likesCount={displayLikes}
                      viewsText={post.views ?? 0}
                      liked={Boolean(likedPostIds[post.id])}
                      saved={Boolean(savedPostIds[post.id])}
                      onToggleLike={toggleLikePost}
                      onToggleSave={toggleSavePost}
                      onOpenReply={handleOpenReply}
                    />

                    {isReplyingThisPost && (
                      <div
                        style={{
                          marginTop: "10px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        <textarea
                          rows={2}
                          placeholder="Tulis balasan..."
                          value={replyText}
                          disabled={submittingReply}
                          onChange={(e) => setReplyText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSubmitReply(post.id);
                            }
                          }}
                          style={{
                            width: "100%",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            border: "1px solid #7c3849",
                            fontSize: "13px",
                          }}
                        />
                        {replyError && (
                          <span style={{ color: "#e11d48", fontSize: "12px" }}>
                            {replyError}
                          </span>
                        )}
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "flex-end",
                            gap: "8px",
                          }}
                        >
                          <button
                            type="button"
                            disabled={submittingReply}
                            onClick={() => {
                              setReplyingPostId(null);
                              setReplyText("");
                              setReplyError("");
                            }}
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={submittingReply || !replyText.trim()}
                            onClick={() => handleSubmitReply(post.id)}
                          >
                            {submittingReply ? "Mengirim..." : "Balas"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          })
        ) : (
          <section className="profile-posts">
            <div className="post-item">
              <div className="post-body" style={{ marginTop: 0 }}>
                {activeTab === "posts"
                  ? "Belum ada postingan."
                  : "Belum ada postingan yang di-like."}
              </div>
            </div>
          </section>
        )}
      </main>

      <aside className="profile-sidebar">
        <textarea
          rows={4}
          placeholder={submittingPost ? "Mengirim..." : "What is happening?!"}
          value={newPostContent}
          disabled={submittingPost}
          onChange={(e) => setNewPostContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submitSidebarPost();
            }
          }}
        />
        {postError && (
          <p
            style={{
              color: "#e11d48",
              fontSize: "12px",
              margin: "6px 0 0",
            }}
          >
            {postError}
          </p>
        )}
      </aside>

      {isEditOpen && (
        <div className="edit-backdrop">
          <div className="edit-card">
            <div className="edit-header">
              <span> MAKE UR PROFILE </span>
              <button
                type="button"
                className="edit-close-btn"
                onClick={() => setIsEditOpen(false)}
              >
                {" "}
                X{" "}
              </button>
            </div>

            <div
              className="edit-banner-box"
              onPointerDown={(e) => startDrag("banner", e)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onWheel={(e) => handleWheelZoom("banner", e)}
              style={{ touchAction: "none", cursor: "grab" }}
            >
              <img
                src={draftBanner}
                alt="Ma Banner well"
                className="edit-banner-img"
                draggable={false}
                style={toTransformStyle(draftBannerTransform, {
                  userSelect: "none",
                })}
              />
              <CropGridOverlay />
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) =>
                  handlePickImage(e, setDraftBanner, () =>
                    setDraftBannerTransform(DEFAULT_TRANSFORM)
                  )
                }
              />
              <div
                className="edit-banner-actions"
                style={{ zIndex: 3, gap: "18px" }}
              >
                <button
                  type="button"
                  className="edit-icon-btn"
                  title="Ganti Banner"
                  onClick={() => bannerInputRef.current?.click()}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    backgroundColor: "rgba(35, 35, 35, 0.72)",
                    color: "#ffffff",
                    border: "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 0,
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="edit-icon-btn"
                  title="Reset Banner"
                  onClick={() => {
                    setDraftBanner("/banner.jpg");
                    setDraftBannerTransform(DEFAULT_TRANSFORM);
                  }}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    backgroundColor: "rgba(35, 35, 35, 0.72)",
                    color: "#ffffff",
                    border: "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: 0,
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-end",
                gap: "8px",
                padding: "6px 24px 0",
                fontSize: "11px",
                color: "#3d3135",
              }}
            >
              <span>Zoom Banner ({draftBannerTransform.scale.toFixed(1)}x)</span>
              <input
                type="range"
                min={0.5}
                max={6}
                step={0.1}
                value={draftBannerTransform.scale}
                onChange={(e) =>
                  setDraftBannerTransform((prev) => ({
                    ...prev,
                    scale: Number(e.target.value),
                  }))
                }
                style={{ width: "120px", accentColor: "#7c3849" }}
              />
            </div>

            <div className="edit-modal-profile">
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div className="edit-avatar">
                  <div
                    className="edit-avt-circle"
                    onPointerDown={(e) => startDrag("avatar", e)}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    onWheel={(e) => handleWheelZoom("avatar", e)}
                    style={{
                      position: "relative",
                      touchAction: "none",
                      cursor: "grab",
                    }}
                  >
                    <img
                      src={draftAvatar}
                      alt="ma Profil"
                      draggable={false}
                      style={toTransformStyle(draftAvatarTransform, {
                        userSelect: "none",
                      })}
                    />
                    <CropGridOverlay circular />
                  </div>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) =>
                      handlePickImage(e, setDraftAvatar, () =>
                        setDraftAvatarTransform(DEFAULT_TRANSFORM)
                      )
                    }
                  />
                  <button
                    type="button"
                    className="edit-plus-avt"
                    title="Ganti Foto Profil"
                    onClick={() => avatarInputRef.current?.click()}
                    style={{ zIndex: 3 }}
                  >
                    ⊹
                  </button>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                    marginTop: "10px",
                    fontSize: "11px",
                    color: "#3d3135",
                  }}
                >
                  <span>
                    Zoom Foto ({draftAvatarTransform.scale.toFixed(1)}x)
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={6}
                    step={0.1}
                    value={draftAvatarTransform.scale}
                    onChange={(e) =>
                      setDraftAvatarTransform((prev) => ({
                        ...prev,
                        scale: Number(e.target.value),
                      }))
                    }
                    style={{ width: "120px", accentColor: "#7c3849" }}
                  />
                </div>
              </div>

              <div className="edit-form-col">
                <label className="edit-label">Nama Akun</label>
                <input
                  type="text"
                  className="edit-input"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                />

                <label className="edit-label">Id Akun</label>
                <input
                  type="text"
                  className="edit-input"
                  value={draftUsername}
                  onChange={handleUsernameChange}
                  placeholder="@username"
                />
                <span className="edit-bio-counter">
                  {`${draftUsername.replace("@", "").length}/15`}
                </span>

                <label className="edit-label">Bio</label>
                <textarea
                  maxLength={35}
                  placeholder="Maksimal 35 huruf"
                  className="edit-textarea"
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                />
                <span className="edit-bio-counter">{draftBio.length}/35</span>

                {saveError && (
                  <p
                    style={{
                      color: "#e11d48",
                      fontSize: "12px",
                      margin: "4px 0",
                    }}
                  >
                    {saveError}
                  </p>
                )}

                <button
                  type="button"
                  className="edit-save-btn"
                  onClick={handleSave}
                >
                  ✿ Save ✿
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="profile-layout">Memuat profil...</div>}>
      <ProfileContent />
    </Suspense>
  );
}