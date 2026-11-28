import { prisma } from "@/lib/prisma";
import { authed, json } from "@/lib/route";

type Ctx = { params: Promise<{ id: string }> };

export const GET = authed<Ctx>(async (me, _req, { params }) => {
    const { id } = await params;

    const exists = await prisma.article.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return json({ error: "Artikel tidak ditemukan" }, 404);

    const article = await prisma.article.update({
        where: { id },
        data: { views: { increment: 1 } },
        include: {
        author: { select: { id: true, name: true, username: true, avatarUrl: true } },
        _count: { select: { likes: true, comments: true } },
        likes: { where: { userId: me.id }, select: { userId: true } },
        bookmarks: { where: { userId: me.id }, select: { userId: true } },
        },
    });

    const { likes, bookmarks, _count, ...a } = article;
    return json({
        ...a,
        likeCount: _count.likes,
        isOwner: a.authorId === me.id,
        commentCount: _count.comments,
        liked: likes.length > 0,
        saved: bookmarks.length > 0,
    });
});

export const DELETE = authed<Ctx>(async (me, _req, { params }) => {
    const { id } = await params;

    const article = await prisma.article.findUnique({ where: { id } });
    if (!article) return json({ error: "Artikel tidak ditemukan" }, 404);
    if (article.authorId !== me.id) return json({ error: "Bukan artikelmu" }, 403);

    await prisma.article.delete({ where: { id } });
    return json({ ok: true });
});

export const PUT = authed<Ctx>(async (me, req, { params }) => {
    const { id } = await params;

    const article = await prisma.article.findUnique({
        where: { id },
        select: {
            id: true,
            authorId: true,
        },
    });

    if (!article) {
        return json({ error: "Artikel tidak ditemukan" }, 404);
    }

    if (article.authorId !== me.id) {
        return json({ error: "Bukan artikelmu" }, 403);
    }

    const body = await req.json().catch(() => null);

    if (!body) {
        return json({ error: "Data tidak valid" }, 400);
    }

    const title = String(body.title ?? "").trim();
    const category = String(body.category ?? "").trim();
    const content = String(body.content ?? "").trim();
    const coverImageUrl = String(body.coverImageUrl ?? "").trim();

    const categories = [
        "Technology",
        "Design",
        "Data",
        "Food",
        "Travel",
    ];
    if (title.length < 5) {
        return json(
            { error: "Judul minimal 5 karakter." },
            400
        );
    }
    if (content.length < 80) {
        return json(
            { error: "Isi artikel minimal 80 karakter." },
            400
        );
    }
    if (!categories.includes(category)) {
        return json(
            { error: "Kategori tidak valid." },
            400
        );
    }
    if (coverImageUrl) {
        try {
            new URL(coverImageUrl);
        } catch {
            return json(
                { error: "URL gambar tidak valid." },
                400
            );
        }
    }

    const updated = await prisma.article.update({
        where: { id },
        data: {
            title,
            category,
            content,
            coverImageUrl: coverImageUrl || null,
        },
        select: {
            id: true,
        },
    });

    return json({
        ok: true,
        id: updated.id,
    });
});