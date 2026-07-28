import Link from "next/link";

export default function UnsubscribedPage() {
  return (
    <main className="flex-1 flex items-center justify-center px-6 py-24 text-center">
      <div>
        <h1 className="text-2xl font-semibold">You&apos;re unsubscribed</h1>
        <p className="mt-2 text-sm text-neutral-400">
          We&apos;ve stopped watching that showtime for you. Head back to sign up for another one anytime.
        </p>
        <Link href="/" className="mt-6 inline-block text-sm font-medium underline underline-offset-4">
          Back to SeatFinder
        </Link>
      </div>
    </main>
  );
}
