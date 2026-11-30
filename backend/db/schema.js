// Idempotent schema + demo data. Safe to run on every deploy.
const { query, columns, driver } = require("./index");
const { now, addMinutes, fmt, parse } = require("../lib/time");

const AI = driver === "sqlite" ? "INTEGER PRIMARY KEY AUTOINCREMENT" : "INT NOT NULL AUTO_INCREMENT PRIMARY KEY";

async function migrate() {
    try { await migrate0(); } catch (e) { e.message = `[${global.__step}] ${e.message}`; throw e; }
}
const step = (n) => { global.__step = n; };
async function migrate0() {
    // The original dump has foreign keys with mismatched column types. They block ALTERs and deletes, so drop them.
    if (driver !== "sqlite") {
        step("drop legacy bookings");
        try { await query("DROP TABLE IF EXISTS bookings"); } catch (e) { console.error("drop bookings failed", e.message); }
        step("list fks");
        const fks = await query("SELECT TABLE_NAME AS t, CONSTRAINT_NAME AS c FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL");
        for (const fk of fks) {
            step("drop " + JSON.stringify(fk));
            try { await query(`ALTER TABLE \`${fk.t || fk.TABLE_NAME}\` DROP FOREIGN KEY \`${fk.c || fk.CONSTRAINT_NAME}\``); } catch (e) { console.error("drop fk failed", e.message); }
        }
    }
    const t = [
        `CREATE TABLE IF NOT EXISTS users (id ${AI}, name VARCHAR(255) NOT NULL, email VARCHAR(255) NOT NULL, password VARCHAR(255) NOT NULL, token VARCHAR(255) NOT NULL, image_url VARCHAR(255) NOT NULL DEFAULT '', role INT NOT NULL DEFAULT 0, status INT NOT NULL DEFAULT 0)`,
        `CREATE TABLE IF NOT EXISTS destinations (id ${AI}, code VARCHAR(255) NOT NULL, name VARCHAR(255) NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS busses (id ${AI}, code VARCHAR(255) NOT NULL, capacity INT NOT NULL, model VARCHAR(255) NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS appointments (id ${AI}, code VARCHAR(255) NOT NULL, source VARCHAR(255) NOT NULL, destination VARCHAR(255) NOT NULL, start_datetime DATETIME NOT NULL, end_datetime DATETIME NOT NULL, bus VARCHAR(255) NOT NULL, price INT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS requests (id ${AI}, code VARCHAR(255) NOT NULL, user_email VARCHAR(255) NOT NULL, appointment_code VARCHAR(255) NOT NULL, status INT NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS search_history (id ${AI}, user_id INT NOT NULL, search VARCHAR(255) NOT NULL)`,
    ];
    for (const s of t) {
        const name = s.match(/EXISTS (\w+)/)[1];
        step("create " + name);
        const have = driver === "sqlite" ? await query("SELECT name FROM sqlite_master WHERE type='table' AND name = ?", [name]) : await query("SHOW TABLES LIKE '" + name + "'");
        if (!have.length) await query(s);
    }
    // Added by the redesign: seat number and creation time on a booking request.
    step("columns");
    const cols = await columns("requests");
    step("add seat"); if (!cols.includes("seat")) await query("ALTER TABLE requests ADD COLUMN seat INT NULL");
    step("add created_at"); if (!cols.includes("created_at")) await query("ALTER TABLE requests ADD COLUMN created_at DATETIME NULL");
}

const CITIES = [["CAI", "Cairo"], ["ALEX", "Alexandria"], ["ASW", "Aswan"], ["LUX", "Luxor"], ["HUR", "Hurghada"], ["SIN", "Sinai"], ["HEL", "Helwan"]];
const ROUTES = [
    ["CAI", "ALEX", 180, 120], ["ALEX", "CAI", 180, 120], ["CAI", "HUR", 300, 260], ["HUR", "CAI", 300, 260],
    ["CAI", "LUX", 540, 380], ["LUX", "ASW", 180, 100], ["CAI", "ASW", 840, 520], ["CAI", "SIN", 360, 300],
    ["ALEX", "SIN", 480, 380], ["HEL", "ALEX", 200, 110],
];
const FLEET = [["bus1", 40, "Volvo"], ["bus2", 28, "Mercedes"], ["bus3", 44, "Scania"], ["bus4", 28, "Kia"], ["bus5", 32, "Hyundai"]];

async function ensureBasics() {
    for (const [code, name] of CITIES) {
        const r = await query("SELECT id FROM destinations WHERE code = ?", [code]);
        if (!r.length) await query("INSERT INTO destinations (code, name) VALUES (?, ?)", [code, name]);
    }
    // Old seed buses had capacities of 100 and 12; keep them but make sure a small usable fleet exists.
    const b = await query("SELECT COUNT(*) AS n FROM busses");
    if (Number(b[0].n) < 3) {
        for (const [code, capacity, model] of FLEET) {
            const r = await query("SELECT id FROM busses WHERE code = ?", [code]);
            if (!r.length) await query("INSERT INTO busses (code, capacity, model) VALUES (?, ?, ?)", [code, capacity, model]);
        }
    }
}

// Keep the demo shop window full: make sure there are upcoming trips for the next days.
async function ensureTrips(days = 10, min = 20) {
    const n = now();
    const left = await query("SELECT COUNT(*) AS n FROM appointments WHERE start_datetime >= ?", [n]);
    if (Number(left[0].n) >= min) return 0;
    await ensureBasics();
    const buses = await query("SELECT code FROM busses ORDER BY code");
    const dest = (await query("SELECT code FROM destinations")).map((d) => d.code);
    let made = 0;
    const day0 = n.slice(0, 10) + " 00:00:00";
    for (let d = 0; d < days; d++) {
        for (let i = 0; i < ROUTES.length; i++) {
            const [src, dst, mins, price] = ROUTES[i];
            if (!dest.includes(src) || !dest.includes(dst) || !buses.length) continue;
            if ((d + i) % 2) continue; // about half the routes each day
            const hour = [6, 9, 13, 17, 21][(d + i) % 5];
            const start = addMinutes(day0, d * 1440 + hour * 60 + ((i * 15) % 60));
            if (start <= n) continue;
            const end = addMinutes(start, mins);
            const bus = buses[(d + i) % buses.length].code;
            const clash = await query("SELECT id FROM appointments WHERE bus = ? AND start_datetime < ? AND end_datetime > ?", [bus, end, start]);
            if (clash.length) continue;
            const code = `${src}-${dst}-${start.slice(5, 10).replace("-", "")}${String(hour).padStart(2, "0")}`;
            const dupe = await query("SELECT id FROM appointments WHERE code = ?", [code]);
            if (dupe.length) continue;
            const p = price + ((d * 7 + i * 5) % 5) * 10;
            await query("INSERT INTO appointments (code, source, destination, start_datetime, end_datetime, bus, price) VALUES (?, ?, ?, ?, ?, ?, ?)", [code, src, dst, start, end, bus, p]);
            made++;
        }
    }
    return made;
}

module.exports = { migrate, ensureBasics, ensureTrips };
