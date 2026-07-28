import twilio from 'twilio';
import type { Seat, Subscription } from './types.js';

let client: ReturnType<typeof twilio> | null = null;
function getClient() {
  if (client) return client;
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) throw new Error('TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN are not set');
  client = twilio(sid, token);
  return client;
}

function fromNumber(): string {
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!from) throw new Error('TWILIO_FROM_NUMBER is not set');
  return from;
}

function seatMapUrl(showtimeId: string): string {
  return `https://www.amctheatres.com/showtimes/${showtimeId}/seats`;
}

export async function sendSeatAlertSms(sub: Subscription, matched: Seat[]): Promise<void> {
  if (!sub.phone) throw new Error(`sub ${sub.id} has notify_sms but no phone on file`);
  const seatList = matched
    .slice(0, 5)
    .map((s) => s.label)
    .join(', ');
  const more = matched.length > 5 ? ` +${matched.length - 5} more` : '';
  const movie = sub.movie_title ?? 'your movie';

  await getClient().messages.create({
    to: sub.phone,
    from: fromNumber(),
    body:
      `SeatFinder: ${seatList}${more} just opened for ${movie} at ${sub.theatre_name ?? 'your theatre'} ` +
      `(${sub.showtime_label ?? 'your showtime'}). Book now: ${seatMapUrl(sub.showtime_id)} ` +
      `We've stopped watching this one for you.`,
  });
}
