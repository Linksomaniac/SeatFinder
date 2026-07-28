import sgMail from '@sendgrid/mail';
import type { Seat, Subscription } from './types.js';

let initialized = false;
function ensureInit() {
  if (initialized) return;
  const key = process.env.SENDGRID_API_KEY;
  if (!key) throw new Error('SENDGRID_API_KEY is not set');
  sgMail.setApiKey(key);
  initialized = true;
}

function fromEmail(): string {
  const from = process.env.SENDGRID_FROM_EMAIL;
  if (!from) throw new Error('SENDGRID_FROM_EMAIL is not set');
  return from;
}

function unsubscribeUrl(token: string): string {
  const base = process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000';
  return `${base}/api/unsubscribe?token=${token}`;
}

function seatMapUrl(showtimeId: string): string {
  return `https://www.amctheatres.com/showtimes/${showtimeId}/seats`;
}

export async function sendSeatAlertEmail(sub: Subscription, matched: Seat[]): Promise<void> {
  ensureInit();
  const seatList = matched.map((s) => `${s.label}${s.type ? ` (${s.type})` : ''}`).join(', ');
  const movie = sub.movie_title ?? 'your movie';
  const theatre = sub.theatre_name ?? 'the theatre';

  await sgMail.send({
    to: sub.email,
    from: fromEmail(),
    subject: `Seat open for ${movie}!`,
    text:
      `Good news: ${seatList} just opened up for ${movie} at ${theatre} ` +
      `(${sub.showtime_label ?? 'your showtime'}).\n\n` +
      `Seats move fast, so grab it now: ${seatMapUrl(sub.showtime_id)}\n\n` +
      `We've stopped watching this showtime. Sign up again anytime.\n` +
      `Unsubscribe: ${unsubscribeUrl(sub.unsubscribe_token)}`,
    html:
      `<p>Good news: <strong>${seatList}</strong> just opened up for <strong>${movie}</strong> at ${theatre} ` +
      `(${sub.showtime_label ?? 'your showtime'}).</p>` +
      `<p>Seats move fast, so grab it now: <a href="${seatMapUrl(sub.showtime_id)}">${seatMapUrl(sub.showtime_id)}</a></p>` +
      `<p>We've stopped watching this showtime. Sign up again anytime.</p>` +
      `<p><a href="${unsubscribeUrl(sub.unsubscribe_token)}">Unsubscribe</a></p>`,
  });
}

export async function sendConfirmationEmail(sub: Subscription): Promise<void> {
  ensureInit();
  const movie = sub.movie_title ?? 'your movie';
  const theatre = sub.theatre_name ?? 'your theatre';
  await sgMail.send({
    to: sub.email,
    from: fromEmail(),
    subject: `We're watching your AMC seat`,
    text:
      `We'll email you the moment your seat criteria is met for ${movie} at ${theatre} ` +
      `(${sub.showtime_label ?? 'your showtime'}). We check every ~10 minutes.\n\n` +
      `Unsubscribe anytime: ${unsubscribeUrl(sub.unsubscribe_token)}`,
    html:
      `<p>We'll email you the moment your seat criteria is met for <strong>${movie}</strong> at ${theatre} ` +
      `(${sub.showtime_label ?? 'your showtime'}). We check every ~10 minutes.</p>` +
      `<p><a href="${unsubscribeUrl(sub.unsubscribe_token)}">Unsubscribe anytime</a></p>`,
  });
}
