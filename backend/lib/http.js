class HttpError extends Error {
    constructor(status, msg) { super(msg); this.status = status; }
}
const bad = (msg) => new HttpError(400, msg);
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const str = (v, name, { min = 1, max = 255 } = {}) => {
    if (typeof v !== "string") throw bad(`${name} is required`);
    const s = v.trim();
    if (s.length < min) throw bad(`${name} must be at least ${min} characters`);
    if (s.length > max) throw bad(`${name} must be at most ${max} characters`);
    return s;
};
const int = (v, name, { min = -Infinity, max = Infinity } = {}) => {
    const n = Number(v);
    if (v === "" || v === null || v === undefined || !Number.isInteger(n)) throw bad(`${name} must be a whole number`);
    if (n < min || n > max) throw bad(`${name} must be between ${min} and ${max}`);
    return n;
};
const email = (v) => {
    const s = str(v, "Email", { max: 120 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw bad("Please enter a valid email");
    return s;
};

module.exports = { HttpError, bad, wrap, str, int, email };
