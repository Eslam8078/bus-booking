import React, { useEffect, useState } from "react";
import { api, qs } from "../api";
import TripCard from "../components/TripCard";
import { Empty, Field, Skeletons } from "../components/ui";
import { nowLocal } from "../format";

const today = () => nowLocal().slice(0, 10);

export default function Home() {
    const [cities, setCities] = useState([]);
    const [f, setF] = useState({ from: "", to: "", date: "", maxPrice: "", sort: "", seats: "" });
    const [trips, setTrips] = useState(null);
    const [err, setErr] = useState("");
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

    useEffect(() => { api("/destinations").then(setCities).catch(() => {}); }, []);
    useEffect(() => {
        let live = true;
        setTrips(null); setErr("");
        api("/trips" + qs(f)).then((r) => live && setTrips(r)).catch((e) => live && setErr(e.message));
        return () => { live = false; };
    }, [f]);

    const swap = () => setF({ ...f, from: f.to, to: f.from });
    const clear = () => setF({ from: "", to: "", date: "", maxPrice: "", sort: "", seats: "" });
    const opts = (skip) => cities.filter((c) => c.code !== skip).map((c) => <option key={c.code} value={c.code}>{c.name}</option>);

    return (
        <>
            <section className="hero">
                <div className="container">
                    <h1>Where to next?</h1>
                    <p>Pick a trip, choose your seat, and you're set. <span className="pill">Demo data</span></p>
                </div>
            </section>
            <div className="container">
                <div className="search card">
                    <Field label="From"><select value={f.from} onChange={set("from")} aria-label="From"><option value="">Anywhere</option>{opts(f.to)}</select></Field>
                    <Field label="To"><select value={f.to} onChange={set("to")} aria-label="To"><option value="">Anywhere</option>{opts(f.from)}</select></Field>
                    <Field label="Date"><input type="date" min={today()} value={f.date} onChange={set("date")} aria-label="Date" /></Field>
                    <button className="btn ghost" onClick={swap} title="Swap cities" type="button">⇄ Swap</button>
                </div>

                <div className="toolbar">
                    <Field label="Max price (EGP)"><input type="number" min="0" placeholder="Any" value={f.maxPrice} onChange={set("maxPrice")} /></Field>
                    <Field label="Seats needed">
                        <select value={f.seats} onChange={set("seats")}><option value="">Any</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}</select>
                    </Field>
                    <Field label="Sort by">
                        <select value={f.sort} onChange={set("sort")}>
                            <option value="">Earliest</option><option value="price_asc">Cheapest</option>
                            <option value="price_desc">Highest price</option><option value="duration">Shortest trip</option>
                        </select>
                    </Field>
                    <div className="grow" />
                    <span className="count">{trips ? `${trips.length} trip${trips.length === 1 ? "" : "s"}` : ""}</span>
                    <button className="btn ghost small" onClick={clear}>Clear filters</button>
                </div>

                {err && <div className="alert err">{err}</div>}
                {!trips && !err && <Skeletons />}
                {trips && trips.length === 0 && <Empty title="No trips match"><button className="btn" onClick={clear}>Show all trips</button></Empty>}
                {trips && trips.map((t) => <TripCard key={t.code} t={t} />)}
            </div>
        </>
    );
}
