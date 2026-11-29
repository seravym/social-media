import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";

function maskText(value: string): string {
  const clean = value.replace(/^@+/, "").trim();
  if (!clean) return "*****";
  if (clean.length === 1) return `${clean}*`;
  return clean[0] + "*".repeat(Math.max(4, clean.length - 1));
}

export async function GET() {
  try {
    const items = await prisma.feedback.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: {
          select: { name: true, username: true },
        },
      },
    });

    const masked = items.map((item) => ({
      id: item.id,
      content: item.content,
      createdAt: item.createdAt,
      maskedName: maskText(item.user?.name || "Anonim"),
      maskedUsername: `@${maskText(item.user?.username || "user")}`,
    }));

    return NextResponse.json(masked);
  } catch (err) {
    console.error("GET /api/feedback error:", err);
    return NextResponse.json(
      { error: "Gagal memuat kritik dan saran" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu" },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const content = String(body?.content || "").trim();

    if (!content) {
      return NextResponse.json(
        { error: "Kritik dan saran tidak boleh kosong" },
        { status: 400 }
      );
    }

    const created = await prisma.feedback.create({
      data: { content, userId },
      include: {
        user: {
          select: { name: true, username: true },
        },
      },
    });

    return NextResponse.json({
      id: created.id,
      content: created.content,
      createdAt: created.createdAt,
      maskedName: maskText(created.user?.name || "Anonim"),
      maskedUsername: `@${maskText(created.user?.username || "user")}`,
    });
  } catch (err) {
    console.error("POST /api/feedback error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim kritik dan saran" },
      { status: 500 }
    );
  }
}