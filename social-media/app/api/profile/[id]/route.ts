import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        username: true,
        bio: true,
        avatarUrl: true,
        createdAt: true,
        _count: {
          select: {
            followers: true,
            following: true,
          },
        },
        posts: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            content: true,
            views: true,
            createdAt: true,
            _count: {
              select: {
                comments: true,
                likes: true,
              },
            },
          },
        },
        postComments: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            postId: true,
            content: true,
            createdAt: true,
            post: {
              select: {
                id: true,
                content: true,
                author: {
                  select: {
                    name: true,
                    username: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User tidak ditemukan" },
        { status: 404 }
      );
    }

    const { postComments, ...restUser } = user;

    return NextResponse.json({
      ...restUser,
      replies: postComments,
    });
  } catch (error: unknown) {
    console.error("GET /api/profile/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data profil" },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUserId = await getSessionUserId();
    if (!sessionUserId) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu" },
        { status: 401 }
      );
    }

    const { id } = await params;
    if (sessionUserId !== id) {
      return NextResponse.json(
        { error: "Tidak memiliki izin mengedit profil ini" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: "Data tidak valid" },
        { status: 400 }
      );
    }

    const cleanName = String(body.displayName ?? body.name ?? "").trim();
    const cleanUsername = String(body.username ?? "")
      .trim()
      .toLowerCase()
      .replace(/^@+/, "")
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 15);
    const cleanBio = String(body.bio ?? "").trim().slice(0, 160);

    if (!cleanName) {
      return NextResponse.json(
        { error: "Nama wajib diisi." },
        { status: 400 }
      );
    }

    if (cleanName.length > 50) {
      return NextResponse.json(
        { error: "Nama maksimal 50 karakter." },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9_]{3,15}$/.test(cleanUsername)) {
      return NextResponse.json(
        { error: "Username 3-15 karakter: huruf kecil, angka, atau underscore." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: sessionUserId },
      data: {
        name: cleanName,
        username: cleanUsername,
        bio: cleanBio || null,
      },
      select: {
        id: true,
        name: true,
        username: true,
        bio: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2025"
    ) {
      return NextResponse.json(
        { error: "User tidak ditemukan" },
        { status: 404 }
      );
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Username sudah dipakai pengguna lain" },
        { status: 409 }
      );
    }

    console.error("PUT /api/profile/[id] error:", error);
    const message =
      error instanceof Error ? error.message : "Gagal menyimpan profil";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}