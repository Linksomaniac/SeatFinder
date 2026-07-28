import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="flex-1 bg-black text-neutral-100">
      <div className="mx-auto max-w-xl px-6 py-16">
        <Link href="/" className="text-sm underline underline-offset-4 text-neutral-400">
          &larr; Back to SeatFinder
        </Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Terms and Conditions</h1>
        <p className="mt-2 text-sm text-neutral-500">Last updated July 28, 2026</p>

        <div className="mt-8 space-y-6 text-sm text-neutral-300">
          <section>
            <h2 className="text-base font-semibold text-neutral-100">What this service does</h2>
            <p className="mt-2">
              SeatFinder watches a specific AMC showtime&apos;s public seat map and sends you an email and/or text
              message when a seat matching your chosen criteria becomes available. It is an independent, unofficial
              tool and is not affiliated with, endorsed by, or operated by AMC Theatres.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">No guarantee</h2>
            <p className="mt-2">
              Seats can be booked by other buyers within seconds of becoming available. We check roughly every 90
              seconds, which means a seat may already be gone by the time you receive an alert. SeatFinder is a
              heads-up, not a reservation or a guarantee that a seat will still be available when you act on the
              alert.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">Text messages</h2>
            <p className="mt-2">
              By providing your phone number and opting into text alerts, you consent to receive automated text
              messages from SeatFinder related to the showtime(s) you&apos;ve signed up to watch. Message frequency
              varies with usage — see our{" "}
              <Link href="/privacy" className="underline underline-offset-4">
                Privacy Policy
              </Link>{" "}
              for details. Message and data rates may apply. Reply STOP to opt out at any time, or HELP for
              assistance.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">Your responsibilities</h2>
            <p className="mt-2">
              You&apos;re responsible for providing an AMC seat-picker URL and contact information that&apos;s
              accurate and belongs to you. Don&apos;t use this service to sign up phone numbers or email addresses
              you don&apos;t own or have permission to use.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">No warranty</h2>
            <p className="mt-2">
              This service is provided as-is, with no warranty of any kind. It depends on AMC&apos;s public
              website continuing to work the way it does today; if AMC changes their site, or blocks automated
              access, alerts may stop working without notice.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">Changes</h2>
            <p className="mt-2">
              These terms may be updated from time to time. Continued use of the service after a change means you
              accept the updated terms.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-neutral-100">Contact</h2>
            <p className="mt-2">
              Questions? Email{" "}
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
