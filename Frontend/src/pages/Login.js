import React, { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useApp } from "../App";
import { Field } from "../components/ui";

export default function Login() {
    const { user, login } = useApp();
    const nav = useNavigate();
    const loc = useLocation();
    const [mode, setMode] = useState("in");
    const [f, setF] = useState({ name: "", email: "", password: "" });
    const [err, setErr] = useState("");
    const [busy, setBusy] = useState(false);
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    const to = (loc.state && loc.state.from) || "/";
    if (user) return <Navigate to={to} replace />;

    const submit = async (e) => {
        e.preventDefault();
        setErr(""); setBusy(true);
        try {
            const u = await api(mode === "in" ? "/auth/login" : "/auth/register", { method: "POST", body: mode === "in" ? { email: f.email, password: f.password } : f });
            login(u);
            nav(to, { replace: true });
        } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
    };

    return (
        <div className="container">
            <form className="card auth stack" onSubmit={submit}>
                <h2 style={{ margin: 0 }}>{mode === "in" ? "Welcome back" : "Create your account"}</h2>
                <div className="tabs">
                    <button type="button" className={mode === "in" ? "on" : ""} onClick={() => { setMode("in"); setErr(""); }}>Sign in</button>
                    <button type="button" className={mode === "up" ? "on" : ""} onClick={() => { setMode("up"); setErr(""); }}>Register</button>
                </div>
                {mode === "up" && <Field label="Full name"><input value={f.name} onChange={set("name")} autoComplete="name" required minLength={2} /></Field>}
                <Field label="Email"><input type="email" value={f.email} onChange={set("email")} autoComplete="email" required /></Field>
                <Field label="Password"><input type="password" value={f.password} onChange={set("password")} autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={mode === "up" ? 8 : 1} /></Field>
                {mode === "up" && <div className="meta">At least 8 characters with letters and numbers.</div>}
                {err && <div className="alert err" role="alert">{err}</div>}
                <button className="btn" disabled={busy} style={{ width: "100%" }}>{busy ? "Please wait..." : mode === "in" ? "Sign in" : "Create account"}</button>
            </form>
        </div>
    );
}
