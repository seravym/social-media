import Image from "next/image";
import Link from "next/link";
import LoginForm from "./loginform";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen bg-background text-foreground">
      <section className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-16 lg:px-28">
        <Image
          src="/logoX.png"
          alt="Logo"
          width={48}
          height={48}
          className="mb-6 lg:hidden"
        />
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
          Welcome Back!
        </h1>
        <p className="mt-3 text-lg text-muted">Login with your account</p>

        <div className="mt-8 w-full max-w-[630px] rounded-3xl border border-[#f4a6b3] bg-surface p-6 shadow-[0_10px_40px_-12px_rgba(244,166,179,0.45)] sm:mt-10 sm:rounded-[2.5rem] sm:p-12">
          <LoginForm />
        </div>

        <p className="mt-8 text-muted">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-bold text-[#9b2c5a] hover:underline">
            Create account!
          </Link>
        </p>
      </section>

      <section className="hidden flex-1 items-center justify-center lg:flex">
        <Image
          src="/logoX.png"
          alt="Logo"
          width={280}
          height={280}
          priority
        />
      </section>
    </main>
  );
}