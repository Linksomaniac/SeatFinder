import Link from "next/link";
import SignupForm from "@/app/components/SignupForm";

export default function Home() {
  return (
    <main className="flex-1 bg-black text-neutral-100">
      <div className="mx-auto max-w-xl px-6 py-16">
        <h1 className="text-3xl font-bold tracking-tight">SeatFinder</h1>
        <p className="mt-2 text-neutral-400">
          Get an email or text the instant a seat opens up for an AMC showtime — a specific seat, a specific seat
          type (like recliners), or just any seat at all.
        </p>

        <ol className="mt-8 space-y-3 text-sm text-neutral-300">
          <li>
            <span className="font-semibold text-neutral-100">1.</span> On{" "}
            <a
              href="https://www.amctheatres.com/movies"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
            >
              amctheatres.com
            </a>
            , pick your theatre, movie, and showtime until you reach the seat map.
          </li>
          <li>
            <span className="font-semibold text-neutral-100">2.</span> Copy that page&apos;s URL and paste it below.
          </li>
          <li>
            <span className="font-semibold text-neutral-100">3.</span> We check the seat map every ~90 seconds and
            email or text you the moment your criteria is met.
          </li>
        </ol>

        <div className="mt-10">
          <SignupForm />
        </div>

        <p className="mt-8 text-xs text-neutral-500">
          We only store your email, phone number (if you opt into texts), the showtime URL, and your seat criteria —
          nothing else. Every email includes an unsubscribe link, and replying STOP to any text opts you out too.
          Seats move fast once released, so treat the alert as a heads-up, not a guarantee.
        </p>

        <p className="mt-4 text-xs text-neutral-600">
          <Link href="/privacy" className="underline underline-offset-4">
            Privacy Policy
          </Link>{" "}
          &middot;{" "}
          <Link href="/terms" className="underline underline-offset-4">
            Terms and Conditions
          </Link>
        </p>
      </div>
    </main>
  );
}
