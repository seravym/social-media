import { prisma } from "@/lib/prisma";
import { authed, json } from "@/lib/route";

const IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i;
const HTTP_URL_RE = /^https?:\/\//i;

export const GET = authed(async (me) => {
  const now = new Date();

  await prisma.userStatus.deleteMany({
    where: { expiresAt: { lte: now } },
  });

  const rows = await prisma.userStatus.findMany({
    where: { expiresAt: { gt: now } },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          username: true,
          avatarUrl: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const items = rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    text: row.text,
    imageUrl: row.imageUrl,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    user: {
      id: row.user.id,
      displayName: row.user.name?.trim() || row.user.username,
      username: row.user.username,
      avatarUrl: row.user.avatarUrl,
    },
  }));

  return json({ currentUserId: me.id, items });
});

export const POST = authed(async (me, req) => {
  const body = (await req.json().catch(() => null)) as {
    text?: string;
    imageUrl?: string | null;
  } | null;

  const text =
    typeof body?.text === "string" ? body.text.trim().slice(0, 200) : "";
  const rawImg =
    typeof body?.imageUrl === "string" ? body.imageUrl.trim() : "";
  const imageUrl = rawImg || null;

  if (!text && !imageUrl) {
    return json({ error: "Isi teks atau pilih foto terlebih dahulu." }, 400);
  }

  if (imageUrl) {
    if (imageUrl.length > 700_000) {
      return json({ error: "Ukuran foto terlalu besar." }, 400);
    }
    if (!IMAGE_DATA_URL_RE.test(imageUrl) && !HTTP_URL_RE.test(imageUrl)) {
      return json({ error: "Format foto tidak didukung." }, 400);
    }
  }

  const now = new Date();
  await prisma.userStatus.deleteMany({
    where: { expiresAt: { lte: now } },
  });

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const created = await prisma.userStatus.create({
    data: {
      userId: me.id,
      text,
      imageUrl,
      expiresAt,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          username: true,
          avatarUrl: true,
        },
      },
    },
  });

  return json(
    {
      id: created.id,
      userId: created.userId,
      text: created.text,
      imageUrl: created.imageUrl,
      createdAt: created.createdAt.toISOString(),
      expiresAt: created.expiresAt.toISOString(),
      user: {
        id: created.user.id,
        displayName: created.user.name?.trim() || created.user.username,
        username: created.user.username,
        avatarUrl: created.user.avatarUrl,
      },
    },
    201,
  );
});

export const DELETE = authed(async (me, req) => {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return json({ error: "ID status tidak valid." }, 400);
  }

  const existing = await prisma.userStatus.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });

  if (!existing || existing.userId !== me.id) {
    return json({ error: "Status tidak ditemukan." }, 404);
  }

  await prisma.userStatus.delete({ where: { id } });
  return json({ deleted: true });
});