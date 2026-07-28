export type Criteria =
  | { type: 'any' }
  | { type: 'seat'; label: string }
  | { type: 'seat_type'; value: string };

export type SubscriptionStatus = 'active' | 'notified' | 'cancelled';

export interface Subscription {
  id: string;
  email: string;
  phone: string | null;
  notify_email: boolean;
  notify_sms: boolean;
  showtime_id: string;
  theatre_name: string | null;
  movie_title: string | null;
  showtime_label: string | null;
  criteria: Criteria;
  status: SubscriptionStatus;
  unsubscribe_token: string;
  last_checked_at: string | null;
  last_seat_snapshot: Seat[] | null;
  created_at: string;
}

export interface Seat {
  label: string; // e.g. "F12"
  available: boolean;
  type: string; // e.g. "AMC Signature Recliner", "" for standard seats
}

export interface ShowtimeSnapshot {
  showtimeId: string;
  movieTitle: string | null;
  theatreName: string | null;
  showtimeLabel: string | null;
  seats: Seat[];
  blocked: boolean; // true if the page looked bot-walled / seat map never rendered
}
