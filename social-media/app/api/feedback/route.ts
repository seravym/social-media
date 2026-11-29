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