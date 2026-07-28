import type { Criteria, Seat } from './types.js';

// Returns the seat(s) that satisfy the subscription's criteria and are currently available,
// or an empty array if nothing matches yet.
export function matchSeats(criteria: Criteria, seats: Seat[]): Seat[] {
  const available = seats.filter((s) => s.available);
  switch (criteria.type) {
    case 'any':
      return available;
    case 'seat':
      return available.filter((s) => s.label.toUpperCase() === criteria.label.toUpperCase());
    case 'seat_type':
      return available.filter((s) => s.type.toLowerCase().includes(criteria.value.toLowerCase()));
    default:
      return [];
  }
}
