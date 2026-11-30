const router = require("express").Router();
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { query } = require("../db");
const { wrap, HttpError, bad, str, email } = require("../lib/http");
const { needUser } = require("../lib/auth");

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: Number(u.role), token: u.token });

router.post("/login", wrap(async (req, res) => {
    const mail = email(req.body.email);
    const password = str(req.body.password, "Password", { max: 100 });
    const rows = await query("SELECT * FROM users WHERE LOWER(email) = ?", [mail]);
    const user = rows[0];
    // Same answer for unknown email and wrong password, so nobody can probe which emails exist.
    if (!user || !(await bcrypt.compare(password, user.password))) throw new HttpError(401, "Incorrect email or password");
    await query("UPDATE users SET status = 1 WHERE id = ?", [user.id]);
    res.json(publicUser(user));
}));

router.post("/register", wrap(async (req, res) => {
    const name = str(req.body.name, "Name", { min: 2, max: 40 });
    const mail = email(req.body.email);
    const password = str(req.body.password, "Password", { min: 8, max: 64 });
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) throw bad("Password must contain letters and numbers");
    const exists = await query("SELECT id FROM users WHERE LOWER(email) = ?", [mail]);
    if (exists.length) throw new HttpError(409, "This email is already registered");
    const token = crypto.randomBytes(16).toString("hex");
    const hash = await bcrypt.hash(password, 10);
    const r = await query("INSERT INTO users (name, email, password, token, image_url, role, status) VALUES (?, ?, ?, ?, '', 0, 1)", [name, mail, hash, token]);
    res.status(201).json(publicUser({ id: r.insertId, name, email: mail, role: 0, token }));
}));

router.get("/me", needUser, (req, res) => res.json(publicUser(req.user)));

router.post("/logout", needUser, wrap(async (req, res) => {
    await query("UPDATE users SET status = 0 WHERE id = ?", [req.user.id]);
    res.json({ msg: "Logged out" });
}));

module.exports = router;
