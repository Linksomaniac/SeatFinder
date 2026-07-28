import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="flex-1 bg-black text-neutral-100">
      <div className="mx-auto max-w-xl px-6 py-16">
        <Link href="/" className="text-sm underline underline-offset-4 text-neutral-400">
          &larr; Back to SeatFinder
        </Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="mt-2 text-sm text-neutral-500">Last updated July 28, 2026</p>

        <div className="mt-8 space-y-6 text-sm text-neutral-300">
          <section>
            <h2 className="text-base font-semibold text-neutral-100">What we collect</h2>
            <p className="mt-2">
              When you sign up for a seat alert, we store your email address, and — only if you opt into text
              alerts — your phone number. We also store the AMC showtime URL you gave us and the seat criteria
              you chose (any seat, a specific seat, or a seat type). We don&apos;t collect anything beyond what&apos;s
              needed to send you the alert you asked for.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">How we use it</h2>
            <p className="mt-2">
              Your email and/or phone number are used only to send you the alert(s) you signed up for, and a
              one-time confirmation when you sign up. We do not sell, rent, or share your email address or phone
              number with any third party for marketing purposes. Your contact information is only shared with
              the infrastructure providers required to deliver the alert itself (our email provider and, for text
              alerts, our SMS provider) — never with advertisers or data brokers.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">Text message frequency and charges</h2>
            <p className="mt-2">
              Message frequency depends on your usage: each showtime you watch results in at most <strong>one</strong>{" "}
              text message (sent the moment your seat criteria is met — we stop watching that showtime once
              you&apos;re notified). If you don&apos;t sign up for any alerts, you won&apos;t receive any texts.
              Message and data rates may apply, depending on your mobile carrier and plan.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">Opting out</h2>
            <p className="mt-2">
              Every email includes an unsubscribe link that immediately stops that alert. For text messages, reply{" "}
              <strong>STOP</strong> at any time to opt out, or reply <strong>HELP</strong> for assistance. You can
              also click the unsubscribe link included in every alert email tied to the same subscription.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">Data retention</h2>
            <p className="mt-2">
              We keep your subscription data only as long as needed to watch the showtime you signed up for, or
              until you unsubscribe. We do not use your data for any purpose beyond delivering the alert you
              requested.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">Contact</h2>
            <p className="mt-2">
              Questions about this policy or your data? Email{" "}
              <a href="mailto:nishitsaraf52@gmail.com" className="underline underline-offset-4">
                nishitsaraf52@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
