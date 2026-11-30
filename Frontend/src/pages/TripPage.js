import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useApp } from "../App";
import SeatMap from "../components/SeatMap";
import { Skeletons } from "../components/ui";
import { time, dayLong, duration, egp } from "../format";

const MAX = 5;

export default function TripPage() {
    const { code } = useParams();
    const { user, notify } = useApp();
    const nav = useNavigate();
    const [trip, setTrip] = useState(null);
    const [err, setErr] = useState("");
    const [sel, setSel] = useState([]);
    const [busy, setBusy] = useState(false);

    const load = () => api(`/trips/${code}`).then(setTrip).catch((e) => setErr(e.message));
    useEffect(() => { load(); /* eslint-disable-next-line */ }, [code]);

    if (err) return <div className="container page"><div className="alert err">{err}</div><Link to="/">Back to trips</Link></div>;
    if (!trip) return <div className="container page"><Skeletons /></div>;

    const toggle = (n) => {
        if (sel.includes(n)) return setSel(sel.filter((x) => x !== n));
        if (sel.length >= MAX) return notify(`You can book up to ${MAX} seats at once`, true);
        setSel([...sel, n].sort((a, b) => a - b));
    };

    const book = async () => {
        if (!user) return nav("/login", { state: { from: `/trips/${code}` } });
        setBusy(true);
        try {
            await api("/bookings", { method: "POST", body: { trip_code: code, seats: sel } });
            notify("Booking sent. We'll confirm it shortly.");
            nav("/bookings");
        } catch (e) {
            notify(e.message, true);
            setSel([]);
            load();
        } finally { setBusy(false); }
    };

    const total = sel.length * trip.price;
    return (
        <div className="container page">
            <Link to="/" className="meta">← All trips</Link>
            <h2 style={{ marginTop: 6 }}>{trip.source_name} → {trip.destination_name}</h2>
            <div className="detail">
                <div className="card">
                    <h3 style={{ marginTop: 0 }}>Choose your seats</h3>
                    {trip.past ? <div className="alert err">This trip has already left.</div> :
                        <SeatMap capacity={trip.capacity} taken={trip.taken_seats} selected={sel} onToggle={toggle} />}
                </div>
                <div className="card">
                    <dl className="sum">
                        <dt>Date</dt><dd>{dayLong(trip.start_datetime)}</dd>
                        <dt>Departs</dt><dd>{time(trip.start_datetime)} from {trip.source_name}</dd>
                        <dt>Arrives</dt><dd>{time(trip.end_datetime)} at {trip.destination_name} ({duration(trip.duration_minutes)})</dd>
                        <dt>Bus</dt><dd>{trip.bus} · {trip.model} · {trip.capacity} seats</dd>
                        <dt>Your seats</dt><dd data-testid="chosen">{sel.length ? sel.join(", ") : "None yet"}</dd>
                        <dt>Total</dt><dd style={{ fontSize: 22 }} data-testid="total">{egp(total)}</dd>
                    </dl>
                    <button className="btn accent" style={{ width: "100%" }} disabled={busy || trip.past || sel.length === 0} onClick={book}>
                        {user ? (busy ? "Booking..." : "Book now") : "Sign in to book"}
                    </button>
                    <p className="meta" style={{ marginBottom: 0 }}>Seats are held right away. An admin confirms your booking. You can cancel from My bookings until the bus leaves.</p>
                </div>
            </div>
        </div>
    );
}
