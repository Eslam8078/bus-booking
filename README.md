# Bus Booking

Intercity bus booking app: search trips, pick seats on a seat map, track bookings, and an admin console.

**Live demo:** https://bus-booking-eslam.vercel.app — the API behind it is https://bus-booking-api.vercel.app (health check: https://bus-booking-api.vercel.app/health). Trips and prices shown are demo data.

- **Web:** React (`Frontend/`), responsive for phone and desktop
- **API:** Express + MySQL/TiDB (`backend/`)

## Features
- Search trips by city, date, max price, seats needed; sort by time, price or duration
- Seat map (2+2 layout), up to 5 seats per booking, double-booking protection
- Register / sign in, My bookings (upcoming and history), cancel before departure
- Admin: overview, trips, bookings (accept/decline), buses, cities, with validation (no bus clashes, no past trips)

## Run locally
```
cd backend && npm install && npm start     # needs MySQL, see db/index.js env vars (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)
cd Frontend && npm install && npm start
```
## Tests
```
cd backend && npm test      # API tests (in-memory SQLite, Node 22+)
cd Frontend && npm test
```
