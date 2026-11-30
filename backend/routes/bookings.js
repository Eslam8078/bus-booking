const router = require("express").Router();
const crypto = require("crypto");
const { query } = require("../db");
const { wrap, HttpError, bad, str, int } = require("../lib/http");
const { needUser, needAdmin } = require("../lib/auth");
const { now } = require("../lib/time");

// status: 0 pending, 1 accepted, 2 declined, 3 cancelled by the traveller
const SELECT = `SELECT r.id, r.code, r.user_email, r.appointment_code, r.status, r.seat, r.created_at,
    a.source, a.destination, a.start_datetime, a.end_datetime, a.bus, a.price,
    s.name AS source_name, d.name AS destination_name, u.name AS user_name
  FROM requests r
  LEFT JOIN appointments a ON a.code = r.appointment_code
  LEFT JOIN destinations s ON s.code = a.source
  LEFT JOIN destinations d ON d.code = a.destination
  LEFT JOIN users u ON LOWER(u.email) = LOWER(r.user_email)`;

const shape = (r) => ({ ...r, status: Number(r.status), seat: r.seat === null ? null : Number(r.seat), price: r.price === null ? null : Number(r.price) });

router.post("/", needUser, wrap(async (req, res) => {
    const code = str(req.body.trip_code, "Trip");
    const list = Array.isArray(req.body.seats) ? req.body.seats : [req.body.seat];
    if (list.length < 1 || list.length > 5) throw bad("Choose between 1 and 5 seats");
    const trip = (await query("SELECT a.code, a.start_datetime, b.capacity FROM appointments a LEFT JOIN busses b ON b.code = a.bus WHERE a.code = ?", [code]))[0];
    if (!trip) throw new HttpError(404, "Trip not found");
    if (trip.start_datetime <= now()) throw bad("This trip has already left");
    const seats = [...new Set(list.map((s) => int(s, "Seat", { min: 1, max: Number(trip.capacity) })))];
    const taken = (await query("SELECT seat FROM requests WHERE appointment_code = ? AND status IN (0, 1) AND seat IS NOT NULL", [code])).map((r) => Number(r.seat));
    const clash = seats.filter((s) => taken.includes(s));
    if (clash.length) throw new HttpError(409, `Seat ${clash.join(", ")} was just taken. Please pick another.`);
    const out = [];
    for (const seat of seats) {
        const rc = crypto.randomBytes(4).toString("hex").slice(0, 6);
        await query("INSERT INTO requests (code, user_email, appointment_code, status, seat, created_at) VALUES (?, ?, ?, 0, ?, ?)", [rc, req.user.email, code, seat, now()]);
        out.push({ code: rc, seat });
    }
    res.status(201).json({ bookings: out });
}));

router.get("/mine", needUser, wrap(async (req, res) => {
    const rows = await query(`${SELECT} WHERE LOWER(r.user_email) = LOWER(?) ORDER BY r.id DESC LIMIT 200`, [req.user.email]);
    res.json(rows.map(shape));
}));

router.put("/:id/cancel", needUser, wrap(async (req, res) => {
    const r = (await query(`${SELECT} WHERE r.id = ?`, [req.params.id]))[0];
    if (!r) throw new HttpError(404, "Booking not found");
    const admin = Number(req.user.role) === 1;
    if (!admin && r.user_email.toLowerCase() !== req.user.email.toLowerCase()) throw new HttpError(403, "This is not your booking");
    if (![0, 1].includes(Number(r.status))) throw bad("This booking is already closed");
    if (!admin && r.start_datetime && r.start_datetime <= now()) throw bad("This trip has already left");
    await query("UPDATE requests SET status = ? WHERE id = ?", [admin ? 2 : 3, r.id]);
    res.json({ msg: "Booking cancelled" });
}));

router.get("/", needAdmin, wrap(async (req, res) => {
    const where = [];
    const params = [];
    if (req.query.status !== undefined && req.query.status !== "") { where.push("r.status = ?"); params.push(int(req.query.status, "status", { min: 0, max: 3 })); }
    if (req.query.q) { const l = `%${String(req.query.q).slice(0, 40)}%`; where.push("(r.code LIKE ? OR r.user_email LIKE ? OR r.appointment_code LIKE ?)"); params.push(l, l, l); }
    const rows = await query(`${SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY r.id DESC LIMIT 300`, params);
    res.json(rows.map(shape));
}));

async function decide(req, res, status) {
    const r = (await query("SELECT * FROM requests WHERE id = ?", [req.params.id]))[0];
    if (!r) throw new HttpError(404, "Booking not found");
    if (Number(r.status) === status) return res.json({ msg: "Already done" });
    if (Number(r.status) !== 0) throw bad("Only pending bookings can be accepted or declined");
    await query("UPDATE requests SET status = ? WHERE id = ?", [status, r.id]);
    res.json({ msg: status === 1 ? "Booking accepted" : "Booking declined" });
}
router.put("/:id/accept", needAdmin, wrap((req, res) => decide(req, res, 1)));
router.put("/:id/decline", needAdmin, wrap((req, res) => decide(req, res, 2)));

module.exports = router;
