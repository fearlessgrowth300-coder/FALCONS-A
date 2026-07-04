import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen grid place-items-center px-6 text-center">
      <div>
        <h1 className="text-4xl font-bold">404</h1>
        <p className="opacity-70 mt-2">That page or project doesn&apos;t exist.</p>
        <Link href="/dashboard" className="inline-block mt-6 px-5 py-2.5 rounded-lg bg-brand text-white font-semibold">
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
