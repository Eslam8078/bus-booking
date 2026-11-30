import React, { useCallback, useEffect, useState } from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import { api, qs } from "../api";
import { useApp } from "../App";
import { Empty, Field, Modal, Skeletons } from "../components/ui";
import { day, time, egp, STATUS, toInput } from "../format";

function useLoad(path) {
    const [data, setData] = useState(null);
    const [err, setErr] = useState("");
    const reload = useCallback(() => api(path).then(setData).catch((e) => setErr(e.message)), [path]);
    useEffect(() => { setData(null); reload(); }, [reload]);
    return [data, reload, err];
}

function Dashboard() {
    const [s, , err] = useLoad("/stats");
    const [pending, reload] = useLoad("/bookings?status=0");
    const { notify } = useApp();
    const act = async (id, what) => {
        try { await api(`/bookings/${id}/${what}`, { method: "PUT" }); notify(what === "accept" ? "Accepted" : "Declined"); reload(); }
        catch (e) { notify(e.message, true); }
    };
    if (err) return <div className="alert err">{err}</div>;
    if (!s) return <Skeletons />;
    const k = [["Upcoming trips", s.upcoming_trips], ["Pending bookings", s.pending], ["Confirmed seats", s.confirmed], ["Revenue", egp(s.revenue)], ["Buses", s.buses], ["Cities", s.cities], ["Travellers", s.users]];
    return (
        <>
            <div className="kpis">{k.map(([l, n]) => <div className="card kpi" key={l}><div className="n">{n}</div><div className="l">{l}</div></div>)}</div>
            <div className="two">
                <div className="card">
                    <h3 style={{ marginTop: 0 }}>Waiting for approval</h3>
                    {!pending ? <Skeletons n={1} /> : pending.length === 0 ? <div className="meta">All caught up.</div> :
                        pending.slice(0, 6).map((b) => (
                            <div key={b.id} className="row-between" style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                                <div><strong>{b.user_name || b.user_email}</strong><div className="meta">{b.source} → {b.destination} · seat {b.seat ?? "-"}</div></div>
                                <div className="actions">
                                    <button className="btn ok small" onClick={() => act(b.id, "accept")}>Accept</button>
                                    <button className="btn danger small" onClick={() => act(b.id, "decline")}>Decline</button>
                                </div>
                            </div>
                        ))}
                </div>
                <div className="card">
                    <h3 style={{ marginTop: 0 }}>Popular routes</h3>
                    {s.top_routes.length === 0 ? <div className="meta">No bookings yet.</div> :
                        s.top_routes.map((r) => <div key={r.source + r.destination} className="row-between" style={{ padding: "6px 0" }}><span>{r.source} → {r.destination}</span><span className="pill">{r.bookings} seats</span></div>)}
                </div>
            </div>
        </>
    );
}

function Trips() {
    const [trips, reload, err] = useLoad("/trips?all=1");
    const [cities] = useLoad("/destinations");
    const [buses] = useLoad("/busses");
    const [edit, setEdit] = useState(null);
    const { notify } = useApp();
    const del = async (t) => {
        if (!window.confirm(`Delete trip ${t.code}? Its bookings will be cancelled.`)) return;
        try { await api(`/trips/${t.code}`, { method: "DELETE" }); notify("Trip deleted"); reload(); } catch (e) { notify(e.message, true); }
    };
    if (err) return <div className="alert err">{err}</div>;
    return (
        <>
            <div className="row-between" style={{ marginBottom: 12 }}><h3 style={{ margin: 0 }}>Trips</h3><button className="btn" onClick={() => setEdit({})}>+ New trip</button></div>
            {!trips ? <Skeletons /> : trips.length === 0 ? <Empty title="No trips yet" /> : (
                <table className="table stack-m">
                    <thead><tr><th>Code</th><th>Route</th><th>Departs</th><th>Bus</th><th>Price</th><th>Seats</th><th /></tr></thead>
                    <tbody>{trips.map((t) => (
                        <tr key={t.code}>
                            <td data-l="Code">{t.code}{t.past && <> <span className="pill gray">past</span></>}</td>
                            <td data-l="Route">{t.source_name || t.source} → {t.destination_name || t.destination}</td>
                            <td data-l="Departs">{day(t.start_datetime)} {time(t.start_datetime)}</td>
                            <td data-l="Bus">{t.bus}</td><td data-l="Price">{egp(t.price)}</td>
                            <td data-l="Seats">{t.taken}/{t.capacity}</td>
                            <td><div className="actions">
                                {!t.past && <button className="btn ghost small" onClick={() => setEdit(t)}>Edit</button>}
                                <button className="btn danger small" onClick={() => del(t)}>Delete</button>
                            </div></td>
                        </tr>))}</tbody>
                </table>
            )}
            {edit && <TripForm trip={edit} cities={cities || []} buses={buses || []} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
        </>
    );
}

function TripForm({ trip, cities, buses, onClose, onSaved }) {
    const isNew = !trip.code;
    const [f, setF] = useState({
        source: trip.source || "", destination: trip.destination || "", bus: trip.bus || "", price: trip.price || "",
        start_datetime: trip.start_datetime ? toInput(trip.start_datetime) : "", end_datetime: trip.end_datetime ? toInput(trip.end_datetime) : "",
    });
    const [err, setErr] = useState("");
    const { notify } = useApp();
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    const save = async (e) => {
        e.preventDefault(); setErr("");
        try {
            await api(isNew ? "/trips" : `/trips/${trip.code}`, { method: isNew ? "POST" : "PUT", body: f });
            notify("Trip saved"); onSaved();
        } catch (e2) { setErr(e2.message); }
    };
    const cityOpts = cities.map((c) => <option key={c.code} value={c.code}>{c.name}</option>);
    return (
        <Modal title={isNew ? "New trip" : `Edit ${trip.code}`} onClose={onClose}>
            <form onSubmit={save} className="stack">
                <div className="form2">
                    <Field label="From"><select value={f.source} onChange={set("source")} required><option value="" />{cityOpts}</select></Field>
                    <Field label="To"><select value={f.destination} onChange={set("destination")} required><option value="" />{cityOpts}</select></Field>
                    <Field label="Departs"><input type="datetime-local" value={f.start_datetime} onChange={set("start_datetime")} required /></Field>
                    <Field label="Arrives"><input type="datetime-local" value={f.end_datetime} onChange={set("end_datetime")} required /></Field>
                    <Field label="Bus"><select value={f.bus} onChange={set("bus")} required><option value="" />{buses.map((b) => <option key={b.code} value={b.code}>{b.code} ({b.capacity} seats)</option>)}</select></Field>
                    <Field label="Price (EGP)"><input type="number" min="1" value={f.price} onChange={set("price")} required /></Field>
                </div>
                {err && <div className="alert err" role="alert">{err}</div>}
                <div className="actions" style={{ justifyContent: "flex-end" }}>
                    <button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn">Save</button>
                </div>
            </form>
        </Modal>
    );
}

function Bookings() {
    const [status, setStatus] = useState("");
    const [q, setQ] = useState("");
    const path = "/bookings" + qs({ status, q });
    const [rows, reload, err] = useLoad(path);
    const { notify } = useApp();
    const act = async (id, what) => {
        try { await api(`/bookings/${id}/${what}`, { method: "PUT" }); notify("Done"); reload(); } catch (e) { notify(e.message, true); }
    };
    return (
        <>
            <div className="toolbar" style={{ marginTop: 0 }}>
                <Field label="Status"><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></Field>
                <Field label="Search"><input placeholder="Email, trip or ref" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
            </div>
            {err && <div className="alert err">{err}</div>}
            {!rows ? <Skeletons /> : rows.length === 0 ? <Empty title="No bookings" /> : (
                <table className="table stack-m">
                    <thead><tr><th>Ref</th><th>Traveller</th><th>Trip</th><th>Seat</th><th>Status</th><th /></tr></thead>
                    <tbody>{rows.map((b) => {
                        const [label, kind] = STATUS[b.status];
                        return (
                            <tr key={b.id}>
                                <td data-l="Ref">{b.code}</td><td data-l="Traveller">{b.user_name || b.user_email}</td>
                                <td data-l="Trip">{b.source} → {b.destination} {b.start_datetime && day(b.start_datetime)}</td>
                                <td data-l="Seat">{b.seat ?? "-"}</td>
                                <td data-l="Status"><span className={`pill ${kind}`}>{label}</span></td>
                                <td><div className="actions">
                                    {b.status === 0 && <><button className="btn ok small" onClick={() => act(b.id, "accept")}>Accept</button><button className="btn danger small" onClick={() => act(b.id, "decline")}>Decline</button></>}
                                    {b.status === 1 && <button className="btn ghost small" onClick={() => act(b.id, "cancel")}>Cancel</button>}
                                </div></td>
                            </tr>);
                    })}</tbody>
                </table>
            )}
        </>
    );
}

// Small shared CRUD page for cities and buses.
function Simple({ title, path, fields, cols }) {
    const [rows, reload, err] = useLoad(path);
    const [edit, setEdit] = useState(null);
    const { notify } = useApp();
    const del = async (r) => {
        if (!window.confirm(`Delete ${r.code}?`)) return;
        try { await api(`${path}/${r.id}`, { method: "DELETE" }); notify("Deleted"); reload(); } catch (e) { notify(e.message, true); }
    };
    return (
        <>
            <div className="row-between" style={{ marginBottom: 12 }}><h3 style={{ margin: 0 }}>{title}</h3><button className="btn" onClick={() => setEdit({})}>+ Add</button></div>
            {err && <div className="alert err">{err}</div>}
            {!rows ? <Skeletons /> : (
                <table className="table stack-m">
                    <thead><tr>{cols.map((c) => <th key={c[0]}>{c[1]}</th>)}<th /></tr></thead>
                    <tbody>{rows.map((r) => (
                        <tr key={r.id}>{cols.map((c) => <td key={c[0]} data-l={c[1]}>{r[c[0]]}</td>)}
                            <td><div className="actions"><button className="btn ghost small" onClick={() => setEdit(r)}>Edit</button><button className="btn danger small" onClick={() => del(r)}>Delete</button></div></td>
                        </tr>))}</tbody>
                </table>
            )}
            {edit && <SimpleForm title={title} path={path} item={edit} fields={fields} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
        </>
    );
}

function SimpleForm({ title, path, item, fields, onClose, onSaved }) {
    const isNew = !item.id;
    const [f, setF] = useState(Object.fromEntries(fields.map(([k]) => [k, item[k] ?? ""])));
    const [err, setErr] = useState("");
    const { notify } = useApp();
    const save = async (e) => {
        e.preventDefault(); setErr("");
        try { await api(isNew ? path : `${path}/${item.id}`, { method: isNew ? "POST" : "PUT", body: f }); notify("Saved"); onSaved(); } catch (e2) { setErr(e2.message); }
    };
    return (
        <Modal title={`${isNew ? "Add" : "Edit"} ${title.toLowerCase()}`} onClose={onClose}>
            <form onSubmit={save} className="stack">
                {fields.map(([k, label, type, lockOnEdit]) => (
                    <Field key={k} label={label}><input type={type || "text"} value={f[k]} disabled={!isNew && lockOnEdit} onChange={(e) => setF({ ...f, [k]: e.target.value })} required /></Field>
                ))}
                {err && <div className="alert err" role="alert">{err}</div>}
                <div className="actions" style={{ justifyContent: "flex-end" }}><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button className="btn">Save</button></div>
            </form>
        </Modal>
    );
}

export default function Admin() {
    const links = [["", "Overview"], ["trips", "Trips"], ["bookings", "Bookings"], ["buses", "Buses"], ["cities", "Cities"]];
    return (
        <div className="container page">
            <h2>Admin</h2>
            <div className="alert okk">Trips auto-generated by the system are demo data. Edit or delete them freely.</div>
            <div className="subnav">{links.map(([to, l]) => <NavLink key={to} to={`/admin/${to}`} end>{l}</NavLink>)}</div>
            <Routes>
                <Route index element={<Dashboard />} />
                <Route path="trips" element={<Trips />} />
                <Route path="bookings" element={<Bookings />} />
                <Route path="buses" element={<Simple title="Buses" path="/busses" fields={[["code", "Code", "text", true], ["capacity", "Seats", "number"], ["model", "Model"]]} cols={[["code", "Code"], ["model", "Model"], ["capacity", "Seats"]]} />} />
                <Route path="cities" element={<Simple title="Cities" path="/destinations" fields={[["code", "Code", "text", true], ["name", "Name"]]} cols={[["code", "Code"], ["name", "Name"]]} />} />
            </Routes>
        </div>
    );
}
