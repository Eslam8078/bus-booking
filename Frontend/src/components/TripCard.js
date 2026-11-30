import React from "react";
import { Link } from "react-router-dom";
import { time, day, duration, egp } from "../format";

export default function TripCard({ t }) {
    const left = t.available;
    return (
        <div className="card trip" data-testid="trip-card">
            <div className="route">
                <div><div className="t">{time(t.start_datetime)}</div><div className="c">{t.source_name || t.source}</div></div>
                <div className="line"><span>{duration(t.duration_minutes)}</span></div>
                <div><div className="t">{time(t.end_datetime)}</div><div className="c">{t.destination_name || t.destination}</div></div>
            </div>
            <div>
                <div className="meta">{day(t.start_datetime)}</div>
                <div className="meta">Bus {t.bus} · {t.model}</div>
                <span className={`pill ${left === 0 ? "bad" : left <= 6 ? "warn" : "ok"}`}>{left === 0 ? "Sold out" : `${left} seats left`}</span>
            </div>
            <div className="right">
                <div className="price">{egp(t.price)}<small> / seat</small></div>
                {left === 0 ? <button className="btn" disabled>Sold out</button> : <Link className="btn accent" to={`/trips/${t.code}`}>Choose seats</Link>}
            </div>
        </div>
    );
}
