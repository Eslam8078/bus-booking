const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const d = (s) => new Date(String(s).replace(" ", "T").slice(0, 16) + ":00Z");

export const time = (s) => String(s).slice(11, 16);
export const day = (s) => { const x = d(s); return `${DAYS[x.getUTCDay()]}, ${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}`; };
export const dayLong = (s) => `${day(s)} ${d(s).getUTCFullYear()}`;
export const duration = (m) => `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`;
export const egp = (n) => `${Number(n).toLocaleString("en-US")} EGP`;
export const toInput = (s) => String(s).slice(0, 16).replace(" ", "T");
export const STATUS = { 0: ["Pending", "warn"], 1: ["Confirmed", "ok"], 2: ["Declined", "bad"], 3: ["Cancelled", "gray"] };
export const nowLocal = () => new Date().toLocaleString("sv-SE", { timeZone: "Africa/Cairo" }).slice(0, 16);
