import Link from "next/link";
import { getUser } from "@/lib/auth";
import { demoMode } from "@/lib/env";

export default async function Home() {
  const user = await getUser();
  return (
    <main className="min-h-screen">
      <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <div className="font-bold text-lg">
          Falcons<span className="text-brand">Builder</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <Link href="/dashboard" className="px-4 py-2 rounded-lg bg-brand text-white font-medium">
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="px-3 py-2 opacity-80 hover:opacity-100">
                Log in
              </Link>
              <Link href="/signup" className="px-4 py-2 rounded-lg bg-brand text-white font-medium">
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>

      <section className="px-6 pt-24 pb-16 text-center max-w-3xl mx-auto">
        <div className="inline-block mb-5 px-3 py-1 rounded-full text-xs font-medium bg-brand/15 text-brand">
          AI website builder
        </div>
        <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight">
          Describe it. <span className="text-brand">Ship it.</span>
        </h1>
        <p className="mt-6 text-lg opacity-75">
          Describe the website you want in plain English. Falcons Builder generates it, previews it
          live, edits it by chat, and publishes it to a URL.
        </p>
        <div className="mt-9 flex items-center justify-center gap-3">
          <Link
            href={user ? "/dashboard" : "/signup"}
            className="px-7 py-3 rounded-xl bg-brand text-white font-semibold"
          >
            {user ? "Go to dashboard" : "Start building free"}
          </Link>
          <Link href="/login" className="px-7 py-3 rounded-xl border border-[var(--line)]">
            Log in
          </Link>
        </div>
        {demoMode() && (
          <p className="mt-6 text-xs opacity-50">
            Running in demo mode — no signup required, data is stored locally.
          </p>
        )}
      </section>

      <section className="px-6 py-16 max-w-5xl mx-auto grid sm:grid-cols-3 gap-5">
        {[
          ["1. Describe", "Tell the AI what you want in a sentence."],
          ["2. Generate & preview", "See a real, working site instantly."],
          ["3. Edit & publish", "Refine by chat, then publish to a URL."],
        ].map(([title, body]) => (
          <div key={title} className="rounded-2xl p-6 border border-[var(--line)] bg-[var(--panel)]">
            <h3 className="font-semibold">{title}</h3>
            <p className="opacity-70 mt-2 text-sm">{body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
