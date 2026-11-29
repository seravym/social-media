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

    if (!user || user.emailVerified) {
      return NextResponse.json({ message: "Kode dikirim ulang apabila akun ditemukan" });
    }

    const last = await prisma.otpCode.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    if (last && Date.now() - last.createdAt.getTime() < 30_000) {
      return NextResponse.json(
        { error: "Mohon tunggu beberapa saat sebelum meminta kode baru" },
        { status: 429 }
      );
    }

    await createOtp(user.id, user.email);
    return NextResponse.json({ message: "Kode OTP tbaru telah dikirimkan" });
  } catch (err) {
    console.error("RESEND ERROR:", err);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}