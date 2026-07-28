import { chromium, type Browser } from 'playwright';
import type { Seat, ShowtimeSnapshot } from './types.js';

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';

// Docker/Firecracker containers give /dev/shm a tiny default (often 64MB),
// which is nowhere near enough for Chromium's shared memory needs and causes
// "Target crashed" on page creation. --disable-dev-shm-usage makes it fall
// back to disk (/tmp) instead. Safe to use everywhere, not just in containers.
export const CHROMIUM_LAUNCH_ARGS = ['--disable-dev-shm-usage'];

function seatUrl(showtimeId: string): string {
  return `https://www.amctheatres.com/showtimes/${showtimeId}/seats`;
}

// Seat inputs look like: <input aria-label="[Occupied ]<Type> <RowLetter><Number>" disabled name="F12">
// disabled === seat is occupied. The trailing token of aria-label matches `name`, which is the
// clean row+number seat label (e.g. "F12"). Everything between an optional leading "Occupied"
// and the trailing seat label is the seat type (e.g. "AMC Signature Recliner", or "" for standard seats).
function parseSeat(aria: string, name: string, disabled: boolean): Seat {
  let text = aria.replace(/^Occupied\s*/i, '');
  if (text.endsWith(name)) {
    text = text.slice(0, text.length - name.length).trim();
  }
  return { label: name, available: !disabled, type: text };
}

export async function scrapeShowtime(showtimeId: string, browser?: Browser): Promise<ShowtimeSnapshot> {
  const ownBrowser = !browser;
  const b = browser ?? (await chromium.launch({ headless: true, args: CHROMIUM_LAUNCH_ARGS }));
  const context = await b.newContext({
    userAgent: USER_AGENT,
    viewport: { width: 1400, height: 1000 },
    locale: 'en-US',
  });
  const page = await context.newPage();

  const empty: ShowtimeSnapshot = {
    showtimeId,
    movieTitle: null,
    theatreName: null,
    showtimeLabel: null,
    seats: [],
    blocked: false,
  };

  try {
    // 90s, not 45s: production logs showed occasional page.goto timeouts from
    // Fly's network path to AMC's CDN that never happened locally (13s loads),
    // suggesting network variance rather than a hard block — give it more room
    // before giving up on a showtime for this round.
    await page.goto(seatUrl(showtimeId), { waitUntil: 'domcontentloaded', timeout: 90000 });

    // The seat map is a client-rendered SVG+input overlay that hydrates a few seconds after
    // domcontentloaded; waitForSelector on it is flaky (element attaches before its attributes
    // populate), so a flat settle delay is the reliable option here.
    await page.waitForTimeout(8000);

    const foundSeats = (await page.$$('input[aria-label]')).length > 0;
    const bodyText = await page.evaluate(() => document.body.innerText);

    if (!foundSeats) {
      const soldOut = /sold out/i.test(bodyText);
      const looksLikeSeatPage = /showtime information/i.test(bodyText);
      return { ...empty, blocked: !soldOut && !looksLikeSeatPage };
    }

    const rawSeats = await page.$$eval('input[aria-label]', (els) =>
      els
        .filter((e) => /^[A-Z]+\d+$/i.test((e as HTMLInputElement).name))
        .map((e) => ({
          aria: e.getAttribute('aria-label') ?? '',
          name: (e as HTMLInputElement).name,
          disabled: (e as HTMLInputElement).disabled,
        }))
    );
    const seats = rawSeats.map((s) => parseSeat(s.aria, s.name, s.disabled));

    const lines = bodyText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const idx = lines.findIndex((l) => /showtime information/i.test(l));
    const movieTitle = idx >= 0 ? lines[idx + 1] ?? null : null;
    const theatreName = idx >= 0 ? lines[idx + 2] ?? null : null;
    const showtimeLabel = idx >= 0 ? `${lines[idx + 3] ?? ''} ${lines[idx + 4] ?? ''}`.trim() : null;

    return { showtimeId, movieTitle, theatreName, showtimeLabel: showtimeLabel || null, seats, blocked: false };
  } catch (err) {
    console.error(`scrape failed for showtime ${showtimeId}:`, (err as Error).message);
    return { ...empty, blocked: true };
  } finally {
    await context.close();
    if (ownBrowser) await b.close();
  }
}
