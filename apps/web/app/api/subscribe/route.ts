import { NextResponse } from "next/server";
import { getSupabase } from "@/app/lib/supabase";
import { extractShowtimeId, type Criteria } from "@/app/lib/types";
import { sendConfirmationEmail } from "@/app/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_RE = /^\+[1-9]\d{1,14}$/;

// Accepts E.164 (+15551234567), a bare 10-digit US number, or an 11-digit
// number already starting with a US country code, and normalizes to E.164.
// Rejects anything else rather than guessing at other countries' formats.
function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s()-]/g, "");
  if (E164_RE.test(digits)) return digits;
  const bareDigits = digits.replace(/\D/g, "");
  if (bareDigits.length === 10) return `+1${bareDigits}`;
  if (bareDigits.length === 11 && bareDigits.startsWith("1")) return `+${bareDigits}`;
  return null;
}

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

  const {
    email,
    amcUrl,
    criteria: rawCriteria,
    phone: rawPhone,
    notifyEmail,
    notifySms,
  } = (body ?? {}) as Record<string, unknown>;

  if (typeof email !== "string" || !EMAIL_RE.test(email.trim())) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const wantsEmail = notifyEmail !== false;
  const wantsSms = notifySms === true;
  if (!wantsEmail && !wantsSms) {
    return NextResponse.json({ error: "Pick at least one notification method." }, { status: 400 });
  }

  let phone: string | null = null;
  if (wantsSms) {
    if (typeof rawPhone !== "string" || !rawPhone.trim()) {
      return NextResponse.json({ error: "Enter a phone number to receive text alerts." }, { status: 400 });
    }
    phone = normalizePhone(rawPhone.trim());
    if (!phone) {
      return NextResponse.json(
        { error: "Enter a valid phone number (US numbers, or include a country code like +44...)." },
        { status: 400 }
      );
    }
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
        phone,
        notify_email: wantsEmail,
        notify_sms: wantsSms,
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
