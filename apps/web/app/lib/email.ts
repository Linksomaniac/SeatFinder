import sgMail from "@sendgrid/mail";

function unsubscribeUrl(token: string): string {
  const base = process.env.PUBLIC_BASE_URL ?? "http://localhost:3000";
  return `${base}/api/unsubscribe?token=${token}`;
}

export async function sendConfirmationEmail(params: {
  email: string;
  showtimeId: string;
  unsubscribeToken: string;
}): Promise<void> {
  const key = process.env.SENDGRID_API_KEY;
  const from = process.env.SENDGRID_FROM_EMAIL;
  if (!key || !from) {
    console.warn("SendGrid not configured; skipping confirmation email");
    return;
  }
  sgMail.setApiKey(key);
  const seatMapUrl = `https://www.amctheatres.com/showtimes/${params.showtimeId}/seats`;

  await sgMail.send({
    to: params.email,
    from,
    subject: "We're watching your AMC seat",
    text:
      `We'll email you the moment your seat criteria is met for this showtime: ${seatMapUrl}\n\n` +
      `We check roughly every 90 seconds.\n\n` +
      `Unsubscribe anytime: ${unsubscribeUrl(params.unsubscribeToken)}`,
    html:
      `<p>We'll email you the moment your seat criteria is met for <a href="${seatMapUrl}">this showtime</a>.</p>` +
      `<p>We check roughly every 90 seconds.</p>` +
      `<p><a href="${unsubscribeUrl(params.unsubscribeToken)}">Unsubscribe anytime</a></p>`,
  });
}
