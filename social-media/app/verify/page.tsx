import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import VerifyForm from "./verifyform";

export default function VerifyPage() {
  return (
    <main className="flex min-h-screen bg-background text-foreground">
      <section className="flex flex-1 flex-col justify-center px-6 py-10 sm:px-16 lg:px-28">
        <Link
          href="/signup"
          aria-label="Kembali"
          className="mb-6 flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent transition hover:bg-line"
        >
          ←
        </Link>

        <Image
          src="/logoX.png"
          alt="Logo"
          width={48}
          height={48}
          className="mb-6 lg:hidden"
        />

        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
          Verifikasi Akun
        </h1>
        <p className="mt-3 text-base text-muted sm:text-lg">
          Masukkan kode OTP 6 digit yang dikirim ke email kamu
        </p>

        <div className="mt-8 w-full max-w-[560px] rounded-3xl border border-line bg-surface p-6 shadow-sm sm:mt-10 sm:rounded-[2.5rem] sm:p-10">
          <Suspense>
            <VerifyForm />
          </Suspense>
        </div>
      </section>

      <section className="hidden flex-1 items-center justify-center lg:flex">
        <Image src="/logoX.png" alt="Logo" width={280} height={280} priority />
      </section>
    </main>
  );
}