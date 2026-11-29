"use client";
import { useEffect, useState } from "react";

type FeedbackItem = {
  id: string;
  content: string;
  createdAt: string;
  maskedName: string;
  maskedUsername: string;
};

export default function FeedbackPage() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadFeedback = async () => {
    try {
      const res = await fetch("/api/feedback", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setItems(data);
    } catch {}
  };

  useEffect(() => {
    loadFeedback();
    const timer = setInterval(loadFeedback, 3000);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.error || "Gagal mengirim");
        return;
      }

      setItems((prev) => [data, ...prev]);
      setContent("");
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main style={{ maxWidth: 640, margin: "24px auto", padding: "0 16px" }}>
      <h1 style={{ fontSize: "22px", fontWeight: 800, color: "#5b2733", marginBottom: "12px" }}>
        Kritik & Saran
      </h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: "20px" }}>
        <textarea
          rows={3}
          placeholder="Tulis kritik atau saran (identitasmu otomatis disensor jadi a****)..."
          value={content}
          disabled={submitting}
          onChange={(e) => setContent(e.target.value)}
          style={{
            width: "100%",
            padding: "12px",
            borderRadius: "12px",
            border: "1.5px solid #7c3849",
            backgroundColor: "#fbf7f8",
            outline: "none",
            resize: "vertical",
          }}
        />
        {error && (
          <p style={{ color: "#e11d48", fontSize: "12px", margin: "4px 0" }}>
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          style={{
            marginTop: "8px",
            padding: "8px 20px",
            borderRadius: "999px",
            border: "1.5px solid #7c3849",
            backgroundColor: "#cfaab2",
            color: "#181518",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {submitting ? "Mengirim..." : "Kirim"}
        </button>
      </form>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {items.length > 0 ? (
          items.map((item) => (
            <div
              key={item.id}
              style={{
                border: "1.5px solid #7c3849",
                backgroundColor: "#fbf7f8",
                borderRadius: "12px",
                padding: "12px 16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <strong style={{ fontSize: "14px", color: "#181518" }}>
                  {item.maskedName}
                </strong>
                <span style={{ fontSize: "13px", color: "#6f676a" }}>
                  {item.maskedUsername}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "14px", color: "#181518" }}>
                {item.content}
              </p>
            </div>
          ))
        ) : (
          <p style={{ fontSize: "14px", color: "#6f676a" }}>
            Belum ada kritik dan saran.
          </p>
        )}
      </div>
    </main>
  );
}