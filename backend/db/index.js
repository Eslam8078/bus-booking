// One tiny query layer. MySQL/TiDB in production, node:sqlite for tests (DB_DRIVER=sqlite).
const driver = process.env.DB_DRIVER || "mysql";
let query, columns;

if (driver === "sqlite") {
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(process.env.SQLITE_PATH || ":memory:");
    query = async (sql, params = []) => {
        const stmt = db.prepare(sql);
        if (/^\s*(select|pragma|with)/i.test(sql)) return stmt.all(...params).map((r) => ({ ...r }));
        const r = stmt.run(...params);
        return { insertId: Number(r.lastInsertRowid), affectedRows: Number(r.changes) };
    };
    columns = async (table) => (await query(`PRAGMA table_info(${table})`)).map((c) => c.name);
} else {
    const mysql = require("mysql");
    const pool = mysql.createPool({
        connectionLimit: 5,
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "root",
        database: process.env.DB_NAME || "test",
        dateStrings: true,
        ssl: process.env.DB_SSL === "1" ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
    });
    query = (sql, params = []) =>
        new Promise((resolve, reject) => pool.query(sql, params, (e, r) => (e ? reject(e) : resolve(r))));
    columns = async (table) => (await query(`SHOW COLUMNS FROM \`${table}\``)).map((c) => c.Field);
}

module.exports = { query, columns, driver };
