import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useApp } from "../App";
import { Empty, Skeletons } from "../components/ui";
import { day, time, egp, STATUS, nowLocal } from "../format";

export default function MyBookings() {
    const { notify } = useApp();
    const [rows, setRows] = useState(null);
    const [tab, setTab] = useState("upcoming");
    const [err, setErr] = useState("");
    const load = () => api("/bookings/mine").then(setRows).catch((e) => setErr(e.message));
    useEffect(() => { load(); }, []);

    const cancel = async (b) => {
        if (!window.confirm(`Cancel seat ${b.seat} on ${b.source_name} → ${b.destination_name}?`)) return;
        try { await api(`/bookings/${b.id}/cancel`, { method: "PUT" }); notify("Booking cancelled"); load(); }
        catch (e) { notify(e.message, true); }
    };

    const nowStr = nowLocal().replace("T", " ");
    const isUp = (b) => b.start_datetime && b.start_datetime >= nowStr && [0, 1].includes(b.status);
    const list = (rows || []).filter((b) => (tab === "upcoming" ? isUp(b) : !isUp(b)));

    return (
        <div className="container page">
            <h2>My bookings</h2>
            <div className="tabs" style={{ maxWidth: 320 }}>
                <button className={tab === "upcoming" ? "on" : ""} onClick={() => setTab("upcoming")}>Upcoming</button>
                <button className={tab === "history" ? "on" : ""} onClick={() => setTab("history")}>History</button>
            </div>
            {err && <div className="alert err">{err}</div>}
            {!rows && !err && <Skeletons />}
            {rows && list.length === 0 && <Empty title={tab === "upcoming" ? "No upcoming trips" : "Nothing here yet"}><Link className="btn" to="/">Find a trip</Link></Empty>}
            {list.map((b) => {
                const [label, kind] = STATUS[b.status] || ["Unknown", "gray"];
                return (
                    <div className="card bk" key={b.id} data-testid="booking">
                        <div>
                            <strong>{b.source_name || b.source} → {b.destination_name || b.destination}</strong>
                            <div className="meta">{b.start_datetime ? `${day(b.start_datetime)} · ${time(b.start_datetime)}` : "Trip removed"}{b.seat ? ` · Seat ${b.seat}` : ""} · Ref {b.code}</div>
                            <div style={{ marginTop: 6 }}><span className={`pill ${kind}`}>{label}</span> {b.price != null && <span className="meta">{egp(b.price)}</span>}</div>
                        </div>
                        {isUp(b) && <button className="btn ghost small" onClick={() => cancel(b)}>Cancel</button>}
                    </div>
                );
            })}
        </div>
    );
}
