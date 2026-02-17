import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold text-zinc-100">JobTracker</h1>
      <p className="max-w-md text-center text-zinc-400">
        Forward job confirmation emails to your unique address. We parse and log
        applications for admin tracking.
      </p>
      <Link
        href="/admin"
        className="rounded-lg bg-zinc-700 px-4 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-600"
      >
        Open Admin Dashboard
      </Link>
    </main>
  );
}
