import { scrapeShowtime } from './scrape.js';
import { matchSeats } from './match.js';

const id = process.argv[2] ?? '145352316';
const snapshot = await scrapeShowtime(id);
console.log('blocked:', snapshot.blocked);
console.log('movie:', snapshot.movieTitle, '| theatre:', snapshot.theatreName, '| when:', snapshot.showtimeLabel);
console.log('total seats:', snapshot.seats.length, 'available:', snapshot.seats.filter((s) => s.available).length);
console.log('sample:', snapshot.seats.slice(0, 3));

const anyMatch = matchSeats({ type: 'any' }, snapshot.seats);
console.log('any-criteria matches:', anyMatch.length);
const seatMatch = matchSeats({ type: 'seat', label: snapshot.seats.find((s) => s.available)?.label ?? 'Z1' }, snapshot.seats);
console.log('specific-seat matches:', seatMatch);
