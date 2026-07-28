import { NextResponse } from "next/server";
import { getSupabase } from "@/app/lib/supabase";
import { extractShowtimeId, type Criteria } from "@/app/lib/types";
import { sendConfirmationEmail } from "@/app/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCriteria(body: unknown): Criteria | null {
  if (typeof body !== "object" || body === null) return null;
  const c = body as Record<string, unknown>;
  if (c.type === "any") return { type: "any" };
  if (c.type === "seat" && typeof c.label === "string") {
    const label = c.label.trim().toUpperCase();
    if (!/^[A-Z]{1,2}\d{1,3}$/.test(label)) return null;
    return { type: "seat", label };
  }
  if (c.type === "seat_type" && typeof c.value === "string") {
    const value = c.value.trim();
    if (!value || value.length > 60) return null;
    return { type: "seat_type", value };
  }
  return null;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { email, amcUrl, criteria: rawCriteria } = (body ?? {}) as Record<string, unknown>;

  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  if (typeof amcUrl !== "string") {
    return NextResponse.json({ error: "Missing AMC seat picker URL." }, { status: 400 });
  }
  const showtimeId = extractShowtimeId(amcUrl);
  if (!showtimeId) {
    return NextResponse.json(
      {
        error:
          "That doesn't look like an AMC seat picker URL. Go to amctheatres.com, pick your showtime, and copy the URL once you're on the seat selection page (it should contain /showtimes/<numbers>).",
      },
      { status: 400 }
    );
  }

  const criteria = validateCriteria(rawCriteria);
  if (!criteria) {
    return NextResponse.json({ error: "Invalid seat criteria." }, { status: 400 });
  }

  let data;
  try {
    const supabase = getSupabase();
    const result = await supabase
      .from("subscriptions")
      .insert({
        email: email.trim(),
        showtime_id: showtimeId,
        criteria,
        status: "active",
      })
      .select()
      .single();
    if (result.error) throw result.error;
    data = result.data;
  } catch (err) {
    console.error("subscribe insert failed:", (err as Error).message);
    return NextResponse.json({ error: "Something went wrong saving your alert. Try again." }, { status: 500 });
  }

  try {
    await sendConfirmationEmail({
      email: data.email,
      showtimeId: data.showtime_id,
      unsubscribeToken: data.unsubscribe_token,
    });
  } catch (err) {
    console.error("confirmation email failed:", (err as Error).message);
  }

  return NextResponse.json({ ok: true });
}
