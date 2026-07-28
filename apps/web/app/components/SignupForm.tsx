"use client";

import { useState, type FormEvent } from "react";

type CriteriaType = "any" | "seat" | "seat_type";

export default function SignupForm() {
  const [amcUrl, setAmcUrl] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifySms, setNotifySms] = useState(false);
  const [criteriaType, setCriteriaType] = useState<CriteriaType>("any");
  const [seatLabel, setSeatLabel] = useState("");
  const [seatTypeValue, setSeatTypeValue] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMessage("");

    if (!notifyEmail && !notifySms) {
      setErrorMessage("Pick at least one notification method.");
      setStatus("error");
      return;
    }

    const criteria =
      criteriaType === "any"
        ? { type: "any" as const }
        : criteriaType === "seat"
          ? { type: "seat" as const, label: seatLabel }
          : { type: "seat_type" as const, value: seatTypeValue };

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          amcUrl,
          criteria,
          notifyEmail,
          notifySms,
          phone: notifySms ? phone : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error ?? "Something went wrong.");
        setStatus("error");
        return;
      }
      setStatus("success");
    } catch {
      setErrorMessage("Network error. Try again.");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-6 text-center">
        <p className="font-medium">You&apos;re all set.</p>
        <p className="mt-1 text-sm text-neutral-400">
          We&apos;ll {notifyEmail && notifySms ? "email and text" : notifySms ? "text" : "email"}{" "}
          <span className="text-neutral-200">{notifySms ? phone : email}</span> the moment your seat opens up. Check
          your inbox for a confirmation.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="amcUrl" className="block text-sm font-medium">
          AMC seat picker URL
        </label>
        <input
          id="amcUrl"
          type="url"
          required
          placeholder="https://www.amctheatres.com/showtimes/123456789/seats"
          value={amcUrl}
          onChange={(e) => setAmcUrl(e.target.value)}
          className="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
        <p className="mt-1 text-xs text-neutral-500">
          On amctheatres.com, pick your theatre, movie, and showtime until you land on the seat map, then copy that
          page&apos;s URL here.
        </p>
      </div>

      <fieldset>
        <legend className="block text-sm font-medium">What are you watching for?</legend>
        <div className="mt-2 space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="criteriaType"
              checked={criteriaType === "any"}
              onChange={() => setCriteriaType("any")}
            />
            Any seat becomes available
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="criteriaType"
              checked={criteriaType === "seat"}
              onChange={() => setCriteriaType("seat")}
            />
            A specific seat opens up
          </label>
          {criteriaType === "seat" && (
            <input
              type="text"
              required
              placeholder="e.g. F12"
              value={seatLabel}
              onChange={(e) => setSeatLabel(e.target.value)}
              className="ml-6 w-32 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-sm outline-none focus:border-blue-500"
            />
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="criteriaType"
              checked={criteriaType === "seat_type"}
              onChange={() => setCriteriaType("seat_type")}
            />
            Any seat of a certain type opens up
          </label>
          {criteriaType === "seat_type" && (
            <input
              type="text"
              required
              placeholder="e.g. recliner"
              value={seatTypeValue}
              onChange={(e) => setSeatTypeValue(e.target.value)}
              className="ml-6 w-48 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-sm outline-none focus:border-blue-500"
            />
          )}
        </div>
      </fieldset>

      <div>
        <label htmlFor="email" className="block text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
        <p className="mt-1 text-xs text-neutral-500">Always required, even if you only want text alerts below.</p>
      </div>

      <fieldset>
        <legend className="block text-sm font-medium">Notify me via</legend>
        <div className="mt-2 space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} />
            Email
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={notifySms} onChange={(e) => setNotifySms(e.target.checked)} />
            Text message
          </label>
          {notifySms && (
            <input
              type="tel"
              required
              placeholder="(555) 123-4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="ml-6 w-48 rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-sm outline-none focus:border-blue-500"
            />
          )}
        </div>
      </fieldset>

      {status === "error" && <p className="text-sm text-red-400">{errorMessage}</p>}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
      >
        {status === "submitting" ? "Saving…" : "Watch this showtime"}
      </button>
    </form>
  );
}
