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

function PostActionBar({
  postKey,
  commentsCount,
  likesCount,
  viewsText,
  saved,
  onToggleSave,
}: {
  postKey: string;
  commentsCount: number | string;
  likesCount: number | string;
  viewsText: number | string;
  saved: boolean;
  onToggleSave: (key: string) => void;
}) {
  return (
    <div className="post-actions">
      <button type="button" className="post-action-btn" aria-label="Komentar">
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

      <button type="button" className="post-action-btn" aria-label="Suka">
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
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
  const userId = initialId || params?.id || "seed_user_alice";

  const [isEditOpen, setIsEditOpen] = useState(false);

  const [displayName, setDisplayName] = useState("Nama Akun");
  const [username, setUsername] = useState("@username");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("/juhoon.jpg");
  const [bannerUrl, setBannerUrl] = useState("/banner.jpg");
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [joinedYear, setJoinedYear] = useState("2026");
  const [posts, setPosts] = useState<ProfilePost[]>([]);
  const [savedPostIds, setSavedPostIds] = useState<Record<string, boolean>>({});

  const [draftName, setDraftName] = useState(displayName);
  const [draftUsername, setDraftUsername] = useState(username);
  const [draftBio, setDraftBio] = useState(bio);
  const [draftAvatar, setDraftAvatar] = useState("/juhoon.jpg");
  const [draftBanner, setDraftBanner] = useState("/banner.jpg");
  const [saveError, setSaveError] = useState("");

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!userId) return;

    fetch(`/api/profile/${userId}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const cleanUname = String(data.username || "username").replace(/^@+/, "");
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
      })
      .catch(() => undefined);
  }, [userId]);

  const toggleSavePost = (postKey: string) => {
    setSavedPostIds((prev) => ({
      ...prev,
      [postKey]: !prev[postKey],
    }));
  };

  const handlePickImage = (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const openEditModal = () => {
    setDraftName(displayName);
    setDraftUsername(username);
    setDraftBio(bio);
    setDraftAvatar(avatarUrl);
    setDraftBanner(bannerUrl);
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
    const savedUname = String(updated?.username || plainUsername).replace(/^@+/, "");

    setDisplayName(updated?.name || cleanName);
    setUsername(`@${savedUname}`);
    setBio(updated?.bio ?? cleanBio);
    setAvatarUrl(draftAvatar);
    setBannerUrl(draftBanner);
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

  return (
    <div className="profile-layout">
      <main className="profile-page">
        <section className="profile-banner">
          <img
            src={bannerUrl}
            alt="banner tercinta"
            className="banner-img"
          />
        </section>

        <section className="profile-information">
          <div className="profile-top-row">
            <div className="profile-picture">
              <img
                src={avatarUrl}
                alt="Ma juhoon Profile"
                className="avatar-img"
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
              <button type="button">Share</button>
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
          <div className="active">Posts</div>
          <div>Replies</div>
          <div>Likes</div>
        </section>

        {posts.length > 0 ? (
          posts.map((post) => (
            <section className="profile-posts" key={post.id}>
              <div className="post-item">
                <div className="post-header-row">
                  <img
                    src={avatarUrl}
                    alt="Foto Profil"
                    className="post-avatar"
                  />
                  <div className="post-author-meta">
                    <strong className="post-display-name">{displayName}</strong>
                    <span className="post-username">{username}</span>
                  </div>
                </div>

                <div className="post-body">
                  <p>{post.content}</p>
                  <PostActionBar
                    postKey={post.id}
                    commentsCount={post._count?.comments ?? 0}
                    likesCount={post._count?.likes ?? 0}
                    viewsText={post.views ?? 0}
                    saved={Boolean(savedPostIds[post.id])}
                    onToggleSave={toggleSavePost}
                  />
                </div>
              </div>
            </section>
          ))
        ) : (
          <>
            <section className="profile-posts">
              <div className="post-item">
                <div className="post-header-row">
                  <img
                    src={avatarUrl}
                    alt="Foto Profil"
                    className="post-avatar"
                  />
                  <div className="post-author-meta">
                    <strong className="post-display-name">{displayName}</strong>
                    <span className="post-username">{username}</span>
                  </div>
                </div>

                <div className="post-body">
                  <p>kenapa aku begadang terus??</p>
                  <PostActionBar
                    postKey="post-1"
                    commentsCount={890}
                    likesCount={15}
                    viewsText="1M"
                    saved={Boolean(savedPostIds["post-1"])}
                    onToggleSave={toggleSavePost}
                  />
                </div>
              </div>
            </section>

            <section className="profile-posts">
              <div className="post-item">
                <div className="post-header-row">
                  <img
                    src={avatarUrl}
                    alt="Foto Profil"
                    className="post-avatar"
                  />
                  <div className="post-author-meta">
                    <strong className="post-display-name">{displayName}</strong>
                    <span className="post-username">{username}</span>
                  </div>
                </div>

                <div className="post-body">
                  <p>Bismillah Front-End A</p>
                  <PostActionBar
                    postKey="post-2"
                    commentsCount={8}
                    likesCount={15}
                    viewsText="1M"
                    saved={Boolean(savedPostIds["post-2"])}
                    onToggleSave={toggleSavePost}
                  />
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <aside className="profile-sidebar">
        <input type="text" placeholder="Search..." />
        <div>
          <h3>Trending</h3>
          <p>#randomtrend</p>
        </div>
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

            <div className="edit-banner-box">
              <img
                src={draftBanner}
                alt="Ma Banner well"
                className="edit-banner-img"
              />
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handlePickImage(e, setDraftBanner)}
              />
              <div className="edit-banner-actions">
                <button
                  type="button"
                  className="edit-icon-btn"
                  title="Ganti Banner"
                  onClick={() => bannerInputRef.current?.click()}
                >
                  🎀📸
                </button>
                <button
                  type="button"
                  className="edit-icon-btn"
                  title="Reset Banner"
                  onClick={() => setDraftBanner("/banner.jpg")}
                >
                  ✦
                </button>
              </div>
            </div>

            <div className="edit-modal-profile">
              <div className="edit-avatar">
                <div className="edit-avt-circle">
                  <img src={draftAvatar} alt="ma Profil" />
                </div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => handlePickImage(e, setDraftAvatar)}
                />
                <button
                  type="button"
                  className="edit-plus-avt"
                  title="Ganti Foto Profil"
                  onClick={() => avatarInputRef.current?.click()}
                >
                  ⊹
                </button>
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
                  <p style={{ color: "#e11d48", fontSize: "12px", margin: "4px 0" }}>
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