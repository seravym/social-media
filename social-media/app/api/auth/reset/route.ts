import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
    code: z.string().regex(/^\d{6}$/),
    password: z.string().min(8),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Password tidak sama",
    path: ["confirmPassword"],
  });

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const { email, code, password } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    const otp = user
      ? await prisma.otpCode.findFirst({
          where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
          orderBy: { createdAt: "desc" },
        })
      : null;

    if (!user || !otp || !(await bcrypt.compare(code, otp.codeHash))) {
      return NextResponse.json({ error: "Kode salah atau kedaluwarsa" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.otpCode.update({ where: { id: otp.id }, data: { usedAt: new Date() } });
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

    return NextResponse.json({ message: "Password berhasil diubah" });
  } catch (err) {
    console.error("RESET ERROR:", err);
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}