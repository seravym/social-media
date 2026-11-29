import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createOtp } from "@/lib/otp";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email) {
      return NextResponse.json({ error: "Email wajib diisi" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (user && user.emailVerified) {
      const last = await prisma.otpCode.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      });
      const tooSoon = last && Date.now() - last.createdAt.getTime() < 30_000;
      if (!tooSoon) await createOtp(user.id, user.email);
    }

    // Respons selalu sama supaya tidak membocorkan email terdaftar
    return NextResponse.json({ message: "Jika email terdaftar, kode dikirim." });
  } catch (err) {
    console.error("FORGOT ERROR:", err);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}