import 'dotenv/config';
import { getSupabase } from './supabase.js';
import { scrapeShowtime } from './scrape.js';
import { matchSeats } from './match.js';
import { sendSeatAlertEmail } from './email.js';
import { sendSeatAlertSms } from './sms.js';
import type { Subscription } from './types.js';

async function main() {
  const supabase = getSupabase();

  const { data, error } = await supabase.from('subscriptions').select('*').eq('status', 'active');
  if (error) throw error;
  const subs = (data ?? []) as Subscription[];

  if (subs.length === 0) {
    console.log('No active subscriptions. Nothing to do.');
    return;
  }

  const byShowtime = new Map<string, Subscription[]>();
  for (const sub of subs) {
    const list = byShowtime.get(sub.showtime_id) ?? [];
    list.push(sub);
    byShowtime.set(sub.showtime_id, list);
  }

  console.log(`Checking ${byShowtime.size} unique showtime(s) for ${subs.length} active subscription(s).`);

  for (const [showtimeId, showtimeSubs] of byShowtime) {
    // Each showtime gets its own fresh browser instance rather than sharing one
    // across the whole run — on a small/constrained machine, resources left
    // over from one scrape were starving the next one, causing it to hang
    // until the navigation timeout (confirmed in production: whichever
    // showtime landed second in a run reliably timed out, first one never did).
    const snapshot = await scrapeShowtime(showtimeId);

    if (snapshot.blocked) {
      console.warn(`Showtime ${showtimeId}: scrape looked blocked/failed, skipping this round.`);
      continue;
    }

    for (const sub of showtimeSubs) {
      const matched = matchSeats(sub.criteria, snapshot.seats);
      const nowIso = new Date().toISOString();

      if (matched.length > 0) {
        console.log(`Match! sub=${sub.id} showtime=${showtimeId} seats=${matched.map((s) => s.label).join(',')}`);
        const enriched: Subscription = {
          ...sub,
          movie_title: sub.movie_title ?? snapshot.movieTitle,
          theatre_name: sub.theatre_name ?? snapshot.theatreName,
          showtime_label: sub.showtime_label ?? snapshot.showtimeLabel,
        };

        let notifiedSomehow = false;
        if (sub.notify_email) {
          try {
            await sendSeatAlertEmail(enriched, matched);
            notifiedSomehow = true;
          } catch (emailErr) {
            console.error(`Failed to email sub=${sub.id}:`, (emailErr as Error).message);
          }
        }
        if (sub.notify_sms) {
          try {
            await sendSeatAlertSms(enriched, matched);
            notifiedSomehow = true;
          } catch (smsErr) {
            console.error(`Failed to text sub=${sub.id}:`, (smsErr as Error).message);
          }
        }

        if (notifiedSomehow) {
          await supabase
            .from('subscriptions')
            .update({
              status: 'notified',
              last_checked_at: nowIso,
              last_seat_snapshot: snapshot.seats,
              movie_title: enriched.movie_title,
              theatre_name: enriched.theatre_name,
              showtime_label: enriched.showtime_label,
            })
            .eq('id', sub.id);
        }
      } else {
        await supabase
          .from('subscriptions')
          .update({
            last_checked_at: nowIso,
            last_seat_snapshot: snapshot.seats,
            movie_title: sub.movie_title ?? snapshot.movieTitle,
            theatre_name: sub.theatre_name ?? snapshot.theatreName,
            showtime_label: sub.showtime_label ?? snapshot.showtimeLabel,
          })
          .eq('id', sub.id);
      }
    }
  }

  console.log('Poll run complete.');
}

main().catch((err) => {
  console.error('Poller run failed:', err);
  process.exit(1);
});
