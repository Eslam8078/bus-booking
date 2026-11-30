// Trip times are stored as plain "YYYY-MM-DD HH:mm:ss" strings in local (Cairo) time.
const TZ = process.env.APP_TZ || "Africa/Cairo";
const pad = (n) => String(n).padStart(2, "0");

const fmt = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
// Treat a naive string as UTC so date math never depends on the server zone.
const parse = (s) => new Date(String(s).replace(" ", "T").slice(0, 19) + "Z");

function now() {
    if (process.env.FAKE_NOW) return process.env.FAKE_NOW;
    return new Date().toLocaleString("sv-SE", { timeZone: TZ }).replace("T", " ");
}

// Accepts "2026-12-01T09:30", "2026-12-01 09:30" or full seconds. Returns normalised string or null.
function normalise(v) {
    if (typeof v !== "string") return null;
    const m = v.trim().match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(:\d{2})?/);
    if (!m) return null;
    const out = `${m[1]} ${m[2]}${m[3] || ":00"}`;
    return isNaN(parse(out)) ? null : out;
}

const addMinutes = (s, min) => fmt(new Date(parse(s).getTime() + min * 60000));
const minutesBetween = (a, b) => Math.round((parse(b) - parse(a)) / 60000);

module.exports = { now, normalise, addMinutes, minutesBetween, parse, fmt };
