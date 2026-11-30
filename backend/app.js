const express = require("express");
const cors = require("cors");
const { load } = require("./lib/auth");
const { migrate } = require("./db/schema");

const app = express();
app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(express.static("public"));
// Make sure the schema is up to date once per cold start (safe to repeat).
let ready;
app.use((req, res, next) => {
    if (!ready) ready = migrate().catch((e) => { ready = null; throw e; });
    ready.then(() => next(), next);
});
app.use(load);

app.get("/health", (req, res) => res.json({ ok: true }));
app.use("/auth", require("./routes/auth"));
app.use("/trips", require("./routes/trips"));
app.use("/bookings", require("./routes/bookings"));
app.use("/", require("./routes/admin")); // /destinations /busses /users /stats

app.use((req, res) => res.status(404).json({ error: "Not found", errors: [{ msg: "Not found" }] }));
app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    const msg = status >= 500 ? "Something went wrong on our side" : err.message;
    if (status >= 500 && process.env.DEBUG_ERRORS) return res.status(status).json({ error: msg, detail: `${err.code || ""} ${err.message}`.slice(0, 300) });
    res.status(status).json({ error: msg, errors: [{ msg }] });
});

module.exports = app;
