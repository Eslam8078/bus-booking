process.env.DB_DRIVER = "sqlite";
process.env.FAKE_NOW = "2026-12-01 08:00:00";
const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const { query } = require("../db");
const { migrate, ensureTrips } = require("../db/schema");
const app = require("../app");

let base;
let server;
const call = async (method, path, body, token) => {
    const res = await fetch(base + path, {
        method,
        headers: { "Content-Type": "application/json", ...(token ? { token } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: await res.json() };
};

test.before(async () => {
    await migrate();
    await query("INSERT INTO users (name, email, password, token, role) VALUES (?, ?, ?, ?, 1)", ["Admin", "admin@test.com", await bcrypt.hash("Admin1234", 4), "admintoken"]);
    await ensureTrips();
    server = app.listen(0);
    base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

test("unknown user gets a clean 401, not a 500", async () => {
    const r = await call("POST", "/auth/login", { email: "nobody@test.com", password: "Whatever1" });
    assert.equal(r.status, 401);
    assert.equal(r.body.error, "Incorrect email or password");
});

test("wrong password gets the same message", async () => {
    const r = await call("POST", "/auth/login", { email: "admin@test.com", password: "Wrong1234" });
    assert.equal(r.status, 401);
    assert.equal(r.body.error, "Incorrect email or password");
});

test("login validates input", async () => {
    assert.equal((await call("POST", "/auth/login", { email: "nope", password: "x" })).status, 400);
    assert.equal((await call("POST", "/auth/login", {})).status, 400);
});

test("register, duplicate email, weak password", async () => {
    const ok = await call("POST", "/auth/register", { name: "Sara Ali", email: "Sara@Test.com", password: "Passw0rd1" });
    assert.equal(ok.status, 201);
    assert.ok(ok.body.token);
    assert.equal((await call("POST", "/auth/register", { name: "Sara Ali", email: "sara@test.com", password: "Passw0rd1" })).status, 409);
    assert.equal((await call("POST", "/auth/register", { name: "Bo Li", email: "bo@test.com", password: "short" })).status, 400);
    assert.equal((await call("POST", "/auth/register", { name: "Bo Li", email: "bo@test.com", password: "onlyletters" })).status, 400);
    const login = await call("POST", "/auth/login", { email: "sara@test.com", password: "Passw0rd1" });
    assert.equal(login.status, 200);
});

test("trips list, search and filter", async () => {
    const all = await call("GET", "/trips");
    assert.equal(all.status, 200);
    assert.ok(all.body.length >= 20);
    assert.ok(all.body.every((t) => t.start_datetime >= "2026-12-01 08:00:00"), "no past trips");
    const cai = await call("GET", "/trips?from=CAI&to=ALEX");
    assert.ok(cai.body.length > 0 && cai.body.every((t) => t.source === "CAI" && t.destination === "ALEX"));
    const cheap = await call("GET", "/trips?maxPrice=150&sort=price_asc");
    assert.ok(cheap.body.every((t) => t.price <= 150));
    const prices = cheap.body.map((t) => t.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
    const byName = await call("GET", "/trips?q=Alexandria");
    assert.ok(byName.body.length > 0);
    assert.equal((await call("GET", "/trips?date=bad")).status, 400);
});

test("search text is not injectable", async () => {
    const r = await call("GET", "/trips?q=" + encodeURIComponent("' OR '1'='1"));
    assert.equal(r.status, 200);
    assert.equal(r.body.length, 0);
});

test("booking needs sign in, validates seats, and blocks double booking", async () => {
    const trips = (await call("GET", "/trips")).body;
    const trip = trips[0];
    assert.equal((await call("POST", "/bookings", { trip_code: trip.code, seats: [1] })).status, 401);
    const u = (await call("POST", "/auth/register", { name: "Omar K", email: "omar@test.com", password: "Passw0rd1" })).body;
    assert.equal((await call("POST", "/bookings", { trip_code: trip.code, seats: [0] }, u.token)).status, 400);
    assert.equal((await call("POST", "/bookings", { trip_code: trip.code, seats: [trip.capacity + 1] }, u.token)).status, 400);
    assert.equal((await call("POST", "/bookings", { trip_code: "nope", seats: [1] }, u.token)).status, 404);
    const ok = await call("POST", "/bookings", { trip_code: trip.code, seats: [3, 4] }, u.token);
    assert.equal(ok.status, 201);
    assert.equal(ok.body.bookings.length, 2);
    const other = (await call("POST", "/auth/register", { name: "Lina M", email: "lina@test.com", password: "Passw0rd1" })).body;
    const dup = await call("POST", "/bookings", { trip_code: trip.code, seats: [4] }, other.token);
    assert.equal(dup.status, 409);
    const detail = await call("GET", `/trips/${trip.code}`);
    assert.deepEqual(detail.body.taken_seats.sort(), [3, 4]);
    assert.equal(detail.body.available, trip.capacity - 2);
});

test("cancel frees the seat, only the owner can cancel", async () => {
    const trip = (await call("GET", "/trips")).body[1];
    const a = (await call("POST", "/auth/register", { name: "Ann Lee", email: "ann@test.com", password: "Passw0rd1" })).body;
    const b = (await call("POST", "/auth/register", { name: "Ben Ray", email: "ben@test.com", password: "Passw0rd1" })).body;
    await call("POST", "/bookings", { trip_code: trip.code, seats: [7] }, a.token);
    const mine = (await call("GET", "/bookings/mine", null, a.token)).body;
    assert.equal(mine.length, 1);
    assert.equal(mine[0].seat, 7);
    assert.equal((await call("PUT", `/bookings/${mine[0].id}/cancel`, null, b.token)).status, 403);
    assert.equal((await call("PUT", `/bookings/${mine[0].id}/cancel`, null, a.token)).status, 200);
    assert.equal((await call("PUT", `/bookings/${mine[0].id}/cancel`, null, a.token)).status, 400);
    assert.equal((await call("POST", "/bookings", { trip_code: trip.code, seats: [7] }, b.token)).status, 201);
});

test("admin accepts and declines, travellers cannot", async () => {
    const trip = (await call("GET", "/trips")).body[2];
    const u = (await call("POST", "/auth/register", { name: "Zed Fox", email: "zed@test.com", password: "Passw0rd1" })).body;
    await call("POST", "/bookings", { trip_code: trip.code, seats: [1, 2] }, u.token);
    const mine = (await call("GET", "/bookings/mine", null, u.token)).body;
    assert.equal((await call("PUT", `/bookings/${mine[0].id}/accept`, null, u.token)).status, 403);
    assert.equal((await call("GET", "/bookings", null, u.token)).status, 403);
    assert.equal((await call("PUT", `/bookings/${mine[0].id}/accept`, null, "admintoken")).status, 200);
    assert.equal((await call("PUT", `/bookings/${mine[1].id}/decline`, null, "admintoken")).status, 200);
    const pending = await call("GET", "/bookings?status=1", null, "admintoken");
    assert.ok(pending.body.some((r) => r.id === mine[0].id));
    const stats = await call("GET", "/stats", null, "admintoken");
    assert.ok(stats.body.confirmed >= 1 && stats.body.revenue > 0);
});

test("admin trip create validates and detects bus clashes", async () => {
    const good = { source: "CAI", destination: "LUX", bus: "bus1", price: 400, start_datetime: "2027-03-01T10:00", end_datetime: "2027-03-01T20:00" };
    assert.equal((await call("POST", "/trips", good)).status, 401);
    const u = (await call("POST", "/auth/register", { name: "Kim Do", email: "kim@test.com", password: "Passw0rd1" })).body;
    assert.equal((await call("POST", "/trips", good, u.token)).status, 403);
    assert.equal((await call("POST", "/trips", { ...good, destination: "CAI" }, "admintoken")).status, 400);
    assert.equal((await call("POST", "/trips", { ...good, start_datetime: "2020-01-01T10:00", end_datetime: "2020-01-01T12:00" }, "admintoken")).status, 400);
    assert.equal((await call("POST", "/trips", { ...good, end_datetime: "2027-03-01T10:20" }, "admintoken")).status, 400);
    assert.equal((await call("POST", "/trips", { ...good, bus: "ghost" }, "admintoken")).status, 400);
    const made = await call("POST", "/trips", good, "admintoken");
    assert.equal(made.status, 201);
    const clash = await call("POST", "/trips", { ...good, source: "CAI", destination: "ALEX", start_datetime: "2027-03-01T12:00", end_datetime: "2027-03-01T15:00" }, "admintoken");
    assert.equal(clash.status, 400);
    assert.match(clash.body.error, /already on trip/);
    assert.equal((await call("DELETE", `/trips/${made.body.code}`, null, "admintoken")).status, 200);
});

test("cities and buses CRUD with guard rails", async () => {
    const c = await call("POST", "/destinations", { code: "dah", name: "Dahab" }, "admintoken");
    assert.equal(c.status, 201);
    assert.equal(c.body.code, "DAH");
    assert.equal((await call("POST", "/destinations", { code: "DAH", name: "Dahab" }, "admintoken")).status, 409);
    assert.equal((await call("DELETE", `/destinations/${c.body.id}`, null, "admintoken")).status, 200);
    const cairo = (await call("GET", "/destinations")).body.find((d) => d.code === "CAI");
    assert.equal((await call("DELETE", `/destinations/${cairo.id}`, null, "admintoken")).status, 409);
    assert.equal((await call("POST", "/busses", { code: "x1", capacity: 2, model: "Tiny" }, "admintoken")).status, 400);
    const bus = await call("POST", "/busses", { code: "bx9", capacity: 30, model: "Volvo" }, "admintoken");
    assert.equal(bus.status, 201);
    assert.equal((await call("DELETE", `/busses/${bus.body.id}`, null, "admintoken")).status, 200);
});
