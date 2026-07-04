import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/app/auth-actions";
import { getUser } from "@/lib/auth";
import { demoMode } from "@/lib/env";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  if (await getUser()) redirect("/dashboard");

  return (
    <main className="min-h-screen grid place-items-center px-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="block text-center font-bold text-lg mb-8">
          Falcons<span className="text-brand">Builder</span>
        </Link>
        <div className="rounded-2xl p-7 border border-[var(--line)] bg-[var(--panel)]">
          <h1 className="text-xl font-bold">Welcome back</h1>
          <p className="opacity-60 text-sm mt-1">Log in to your projects.</p>

          {searchParams.error && (
            <p className="mt-4 text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2">
              {searchParams.error}
            </p>
          )}

          <form action={signIn} className="mt-5 space-y-3">
            <input
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              className="w-full rounded-lg px-3 py-2.5 bg-black/30 border border-[var(--line)] outline-none focus:border-brand"
            />
            <input
              name="password"
              type="password"
              placeholder={demoMode() ? "(not required in demo)" : "Password"}
              className="w-full rounded-lg px-3 py-2.5 bg-black/30 border border-[var(--line)] outline-none focus:border-brand"
            />
            <button className="w-full rounded-lg py-2.5 bg-brand text-white font-semibold">
              Log in
            </button>
          </form>

          <p className="text-sm opacity-70 mt-5 text-center">
            No account?{" "}
            <Link href="/signup" className="text-brand">
              Sign up
            </Link>
          </p>
        </div>
        {demoMode() && (
          <p className="mt-4 text-xs opacity-50 text-center">
            Demo mode: any email works, no password needed.
          </p>
        )}
      </div>
    </main>
  );
}
