const router = require("express").Router();
const { query } = require("../db");
const { wrap, HttpError, bad, str, int } = require("../lib/http");
const { needAdmin, needUser } = require("../lib/auth");
const { now } = require("../lib/time");

// Cities are readable by any signed-in or anonymous visitor (the search form needs them).
router.get("/destinations", wrap(async (req, res) => res.json(await query("SELECT id, code, name FROM destinations ORDER BY name"))));
router.get("/busses", needAdmin, wrap(async (req, res) => res.json((await query("SELECT id, code, capacity, model FROM busses ORDER BY code")).map((b) => ({ ...b, capacity: Number(b.capacity) })))));

router.post("/destinations", needAdmin, wrap(async (req, res) => {
    const code = str(req.body.code, "Code", { min: 2, max: 8 }).toUpperCase();
    const name = str(req.body.name, "Name", { min: 2, max: 30 });
    if ((await query("SELECT id FROM destinations WHERE code = ?", [code])).length) throw new HttpError(409, "This code already exists");
    const r = await query("INSERT INTO destinations (code, name) VALUES (?, ?)", [code, name]);
    res.status(201).json({ id: r.insertId, code, name });
}));
router.put("/destinations/:id", needAdmin, wrap(async (req, res) => {
    const name = str(req.body.name, "Name", { min: 2, max: 30 });
    const r = await query("UPDATE destinations SET name = ? WHERE id = ?", [name, req.params.id]);
    if (!r.affectedRows) throw new HttpError(404, "City not found");
    res.json({ msg: "Saved" });
}));
router.delete("/destinations/:id", needAdmin, wrap(async (req, res) => {
    const d = (await query("SELECT code FROM destinations WHERE id = ?", [req.params.id]))[0];
    if (!d) throw new HttpError(404, "City not found");
    const used = await query("SELECT COUNT(*) AS n FROM appointments WHERE source = ? OR destination = ?", [d.code, d.code]);
    if (Number(used[0].n)) throw new HttpError(409, "This city is used by trips. Delete those trips first.");
    await query("DELETE FROM destinations WHERE id = ?", [req.params.id]);
    res.json({ msg: "Deleted" });
}));

const busBody = (b) => ({
    code: str(b.code, "Code", { min: 2, max: 12 }),
    capacity: int(b.capacity, "Seats", { min: 8, max: 80 }),
    model: str(b.model, "Model", { min: 2, max: 30 }),
});
router.post("/busses", needAdmin, wrap(async (req, res) => {
    const b = busBody(req.body);
    if ((await query("SELECT id FROM busses WHERE code = ?", [b.code])).length) throw new HttpError(409, "This bus code already exists");
    const r = await query("INSERT INTO busses (code, capacity, model) VALUES (?, ?, ?)", [b.code, b.capacity, b.model]);
    res.status(201).json({ id: r.insertId, ...b });
}));
router.put("/busses/:id", needAdmin, wrap(async (req, res) => {
    const cur = (await query("SELECT * FROM busses WHERE id = ?", [req.params.id]))[0];
    if (!cur) throw new HttpError(404, "Bus not found");
    const b = busBody({ ...req.body, code: cur.code });
    const booked = await query("SELECT MAX(r.seat) AS m FROM requests r JOIN appointments a ON a.code = r.appointment_code WHERE a.bus = ? AND r.status IN (0, 1) AND a.start_datetime >= ?", [cur.code, now()]);
    if (booked[0].m && Number(booked[0].m) > b.capacity) throw bad(`Seat ${booked[0].m} is already booked on an upcoming trip`);
    await query("UPDATE busses SET capacity = ?, model = ? WHERE id = ?", [b.capacity, b.model, cur.id]);
    res.json({ msg: "Saved" });
}));
router.delete("/busses/:id", needAdmin, wrap(async (req, res) => {
    const cur = (await query("SELECT code FROM busses WHERE id = ?", [req.params.id]))[0];
    if (!cur) throw new HttpError(404, "Bus not found");
    const used = await query("SELECT COUNT(*) AS n FROM appointments WHERE bus = ?", [cur.code]);
    if (Number(used[0].n)) throw new HttpError(409, "This bus is used by trips. Delete those trips first.");
    await query("DELETE FROM busses WHERE id = ?", [req.params.id]);
    res.json({ msg: "Deleted" });
}));

router.get("/users", needAdmin, wrap(async (req, res) => {
    const rows = await query("SELECT id, name, email, role FROM users ORDER BY id");
    res.json(rows.map((u) => ({ ...u, role: Number(u.role) })));
}));

router.get("/stats", needAdmin, wrap(async (req, res) => {
    const n = now();
    const one = async (sql, p = []) => Number((await query(sql, p))[0].v || 0);
    const stats = {
        upcoming_trips: await one("SELECT COUNT(*) AS v FROM appointments WHERE start_datetime >= ?", [n]),
        buses: await one("SELECT COUNT(*) AS v FROM busses"),
        cities: await one("SELECT COUNT(*) AS v FROM destinations"),
        users: await one("SELECT COUNT(*) AS v FROM users WHERE role = 0"),
        pending: await one("SELECT COUNT(*) AS v FROM requests WHERE status = 0"),
        confirmed: await one("SELECT COUNT(*) AS v FROM requests WHERE status = 1"),
        revenue: await one("SELECT SUM(a.price) AS v FROM requests r JOIN appointments a ON a.code = r.appointment_code WHERE r.status = 1"),
    };
    const top = await query(`SELECT a.source, a.destination, COUNT(*) AS bookings FROM requests r JOIN appointments a ON a.code = r.appointment_code
        WHERE r.status IN (0, 1) GROUP BY a.source, a.destination ORDER BY bookings DESC LIMIT 5`);
    stats.top_routes = top.map((t) => ({ ...t, bookings: Number(t.bookings) }));
    res.json(stats);
}));

module.exports = router;
