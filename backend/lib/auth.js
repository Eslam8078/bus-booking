const { query } = require("../db");
const { HttpError, wrap } = require("./http");

const load = wrap(async (req, res, next) => {
    const raw = req.headers.token || (req.headers.authorization || "").replace(/^Bearer /i, "");
    if (raw) {
        const rows = await query("SELECT id, name, email, role, token FROM users WHERE token = ?", [String(raw)]);
        if (rows[0]) req.user = rows[0];
    }
    next();
});

const needUser = (req, res, next) => (req.user ? next() : next(new HttpError(401, "Please sign in first")));
const needAdmin = (req, res, next) => {
    if (!req.user) return next(new HttpError(401, "Please sign in first"));
    if (Number(req.user.role) !== 1) return next(new HttpError(403, "Admins only"));
    next();
};

module.exports = { load, needUser, needAdmin };
