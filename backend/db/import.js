// Build-time helper: creates the schema and seed data in the free TiDB database (runs once, skips if already imported).
const mysql = require("mysql");
const https = require("https");
const get = (u) => new Promise((res, rej) => https.get(u, (r) => { let d = ""; r.on("data", (c) => d += c); r.on("end", () => res(d)); }).on("error", rej));
const base = { host: process.env.DB_HOST, port: Number(process.env.DB_PORT), user: process.env.DB_USER, password: process.env.DB_PASSWORD, ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } };
const q = (c, s) => new Promise((res, rej) => c.query(s, (e, r) => e ? rej(e) : res(r)));
(async () => {
  const c = mysql.createConnection(base);
  await q(c, "CREATE DATABASE IF NOT EXISTS `" + process.env.DB_NAME + "`");
  await q(c, "USE `" + process.env.DB_NAME + "`");
  const t = await q(c, "SHOW TABLES LIKE 'users'");
  if (t.length) { console.log("already imported"); c.end(); return; }
  const sql = await get("https://raw.githubusercontent.com/Eslam8078/bus-booking/main/database/bus_booking.sql");
  const stmts = sql.split(/;\s*\n/).map((s) => s.split("\n").filter((l) => !l.startsWith("--")).join("\n").trim()).filter((s) => s && !/^\/\*!/.test(s) && !/^(START TRANSACTION|COMMIT|SET )/i.test(s));
  let n = 0;
  for (const s of stmts) { try { await q(c, s); n++; } catch (e) { console.log("ERR", e.code, s.slice(0, 60)); } }
  console.log("executed", n, "of", stmts.length);
  c.end();
})().catch((e) => { console.log("import failed", e.message); process.exit(0); });
