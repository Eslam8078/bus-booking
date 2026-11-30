const router = require("express").Router();
const { query } = require("../db");
const { wrap, HttpError, bad, str, int } = require("../lib/http");
const { needAdmin } = require("../lib/auth");
const { now, normalise, minutesBetween } = require("../lib/time");
const { ensureTrips } = require("../db/schema");

const BASE = `SELECT a.id, a.code, a.source, a.destination, a.start_datetime, a.end_datetime, a.bus, a.price,
    s.name AS source_name, d.name AS destination_name, b.capacity, b.model,
    (SELECT COUNT(*) FROM requests r WHERE r.appointment_code = a.code AND r.status IN (0, 1)) AS taken
  FROM appointments a
  LEFT JOIN destinations s ON s.code = a.source
  LEFT JOIN destinations d ON d.code = a.destination
  LEFT JOIN busses b ON b.code = a.bus`;

const shape = (t) => ({
    ...t,
    price: Number(t.price),
    capacity: Number(t.capacity || 0),
    taken: Number(t.taken),
    available: Math.max(0, Number(t.capacity || 0) - Number(t.taken)),
    duration_minutes: minutesBetween(t.start_datetime, t.end_datetime),
    past: t.start_datetime < now(),
});

let lastTopUp = 0;
async function topUp() {
    if (process.env.DB_DRIVER === "sqlite" || Date.now() - lastTopUp < 3600e3) return;
    lastTopUp = Date.now();
    try { await ensureTrips(); } catch (e) { console.error("top-up failed", e.message); }
}

router.get("/", wrap(async (req, res) => {
    await topUp();
    const { from, to, date, minPrice, maxPrice, q, sort, all } = req.query;
    const where = [];
    const params = [];
    if (!(all === "1" && req.user && Number(req.user.role) === 1)) { where.push("a.start_datetime >= ?"); params.push(now()); }
    if (from) { where.push("a.source = ?"); params.push(String(from)); }
    if (to) { where.push("a.destination = ?"); params.push(String(to)); }
    if (date) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) throw bad("date must look like 2026-12-01");
        where.push("a.start_datetime >= ? AND a.start_datetime <= ?");
        params.push(`${date} 00:00:00`, `${date} 23:59:59`);
    }
    if (minPrice !== undefined && minPrice !== "") { where.push("a.price >= ?"); params.push(int(minPrice, "minPrice", { min: 0 })); }
    if (maxPrice !== undefined && maxPrice !== "") { where.push("a.price <= ?"); params.push(int(maxPrice, "maxPrice", { min: 0 })); }
    if (q) {
        const like = `%${String(q).slice(0, 40)}%`;
        where.push("(a.code LIKE ? OR s.name LIKE ? OR d.name LIKE ? OR a.bus LIKE ?)");
        params.push(like, like, like, like);
    }
    const order = { price_asc: "a.price ASC, a.start_datetime ASC", price_desc: "a.price DESC, a.start_datetime ASC" }[sort];
    const sql = `${BASE} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${order && sort !== "duration" ? order : "a.start_datetime ASC"} LIMIT 300`;
    let trips = (await query(sql, params)).map(shape);
    if (sort === "duration") trips.sort((x, y) => x.duration_minutes - y.duration_minutes);
    if (req.query.seats) {
        const need = int(req.query.seats, "seats", { min: 1, max: 10 });
        trips = trips.filter((t) => t.available >= need);
    }
    res.json(trips);
}));

router.get("/:code", wrap(async (req, res) => {
    const rows = await query(`${BASE} WHERE a.code = ?`, [req.params.code]);
    if (!rows[0]) throw new HttpError(404, "Trip not found");
    const seats = await query("SELECT seat FROM requests WHERE appointment_code = ? AND status IN (0, 1) AND seat IS NOT NULL", [req.params.code]);
    res.json({ ...shape(rows[0]), taken_seats: seats.map((s) => Number(s.seat)) });
}));

async function readTrip(body, ignoreId) {
    const code = body.code ? str(body.code, "Code", { min: 3, max: 30 }).replace(/\s+/g, "-") : null;
    const source = str(body.source, "From");
    const destination = str(body.destination, "To");
    if (source === destination) throw bad("From and To must be different cities");
    const bus = str(body.bus, "Bus");
    const price = int(body.price, "Price", { min: 1, max: 100000 });
    const start = normalise(body.start_datetime);
    const end = normalise(body.end_datetime);
    if (!start || !end) throw bad("Please enter valid start and end times");
    if (start <= now()) throw bad("Start time must be in the future");
    const mins = minutesBetween(start, end);
    if (mins < 45) throw bad("A trip must last at least 45 minutes");
    if (mins > 24 * 60) throw bad("A trip can't last more than 24 hours");
    for (const [c, label] of [[source, "From"], [destination, "To"]]) {
        if (!(await query("SELECT id FROM destinations WHERE code = ?", [c])).length) throw bad(`${label} city does not exist`);
    }
    if (!(await query("SELECT id FROM busses WHERE code = ?", [bus])).length) throw bad("Bus does not exist");
    const clash = await query("SELECT code FROM appointments WHERE bus = ? AND start_datetime < ? AND end_datetime > ? AND id != ?", [bus, end, start, ignoreId || 0]);
    if (clash.length) throw bad(`Bus ${bus} is already on trip ${clash[0].code} at that time`);
    return { code, source, destination, bus, price, start, end };
}

router.post("/", needAdmin, wrap(async (req, res) => {
    const t = await readTrip(req.body);
    const code = t.code || `${t.source}-${t.destination}-${t.start.slice(5, 10).replace("-", "")}${t.start.slice(11, 13)}`;
    if ((await query("SELECT id FROM appointments WHERE code = ?", [code])).length) throw new HttpError(409, "A trip with this code already exists");
    await query("INSERT INTO appointments (code, source, destination, start_datetime, end_datetime, bus, price) VALUES (?, ?, ?, ?, ?, ?, ?)", [code, t.source, t.destination, t.start, t.end, t.bus, t.price]);
    res.status(201).json({ code });
}));

router.put("/:code", needAdmin, wrap(async (req, res) => {
    const cur = (await query("SELECT * FROM appointments WHERE code = ?", [req.params.code]))[0];
    if (!cur) throw new HttpError(404, "Trip not found");
    const t = await readTrip({ ...req.body, code: undefined }, cur.id);
    const booked = await query("SELECT COUNT(*) AS n FROM requests WHERE appointment_code = ? AND status IN (0, 1)", [cur.code]);
    const cap = (await query("SELECT capacity FROM busses WHERE code = ?", [t.bus]))[0].capacity;
    if (Number(booked[0].n) > Number(cap)) throw bad("This bus has fewer seats than already booked");
    await query("UPDATE appointments SET source = ?, destination = ?, start_datetime = ?, end_datetime = ?, bus = ?, price = ? WHERE id = ?", [t.source, t.destination, t.start, t.end, t.bus, t.price, cur.id]);
    res.json({ code: cur.code });
}));

router.delete("/:code", needAdmin, wrap(async (req, res) => {
    const cur = (await query("SELECT id FROM appointments WHERE code = ?", [req.params.code]))[0];
    if (!cur) throw new HttpError(404, "Trip not found");
    await query("UPDATE requests SET status = 2 WHERE appointment_code = ? AND status IN (0, 1)", [req.params.code]);
    await query("DELETE FROM appointments WHERE id = ?", [cur.id]);
    res.json({ msg: "Trip deleted and its bookings were cancelled" });
}));

module.exports = router;
