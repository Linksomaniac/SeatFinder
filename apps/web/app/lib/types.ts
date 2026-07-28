export type Criteria =
  | { type: "any" }
  | { type: "seat"; label: string }
  | { type: "seat_type"; value: string };

const SHOWTIME_ID_RE = /amctheatres\.com\/showtimes\/(\d+)/i;

export function extractShowtimeId(url: string): string | null {
  const match = url.trim().match(SHOWTIME_ID_RE);
  return match ? match[1] : null;
}
