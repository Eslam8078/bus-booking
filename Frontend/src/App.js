import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { api, getUser, saveUser } from "./api";
import { Toast } from "./components/ui";
import Home from "./pages/Home";
import TripPage from "./pages/TripPage";
import MyBookings from "./pages/MyBookings";
import Login from "./pages/Login";
import Admin from "./pages/Admin";

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

function Nav() {
    const { user, logout } = useApp();
    const [open, setOpen] = useState(false);
    const loc = useLocation();
    useEffect(() => setOpen(false), [loc.pathname]);
    return (
        <header className={`nav${open ? " open" : ""}`}>
            <div className="container">
                <Link to="/" className="brand"><span>BUS</span> Booking</Link>
                <button className="burger" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? "✕" : "☰"}</button>
                <nav className="nav-links">
                    <NavLink to="/" end>Trips</NavLink>
                    {user && <NavLink to="/bookings">My bookings</NavLink>}
                    {user && user.role === 1 && <NavLink to="/admin">Admin</NavLink>}
                </nav>
                <div className="nav-user">
                    {user ? (
                        <>
                            <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
                            <span>{user.name}</span>
                            <button className="btn ghost small" onClick={logout}>Sign out</button>
                        </>
                    ) : <Link className="btn accent small" to="/login">Sign in</Link>}
                </div>
            </div>
        </header>
    );
}

export const RequireUser = ({ admin, children }) => {
    const { user } = useApp();
    const loc = useLocation();
    if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
    if (admin && user.role !== 1) return <Navigate to="/" replace />;
    return children;
};

export default function App() {
    const [user, setUser] = useState(getUser());
    const [toast, setToast] = useState(null);
    const nav = useNavigate();
    const notify = useCallback((msg, err = false) => setToast({ msg, err }), []);
    const login = (u) => { saveUser(u); setUser(u); };
    const logout = useCallback(async () => {
        try { await api("/auth/logout", { method: "POST" }); } catch { /* already signed out */ }
        saveUser(null); setUser(null); nav("/");
    }, [nav]);
    useEffect(() => {
        const h = () => { setUser(null); };
        window.addEventListener("bb-logout", h);
        return () => window.removeEventListener("bb-logout", h);
    }, []);
    return (
        <Ctx.Provider value={{ user, login, logout, notify }}>
            <Nav />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/trips/:code" element={<TripPage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/bookings" element={<RequireUser><MyBookings /></RequireUser>} />
                <Route path="/admin/*" element={<RequireUser admin><Admin /></RequireUser>} />
                <Route path="*" element={<div className="container page"><h2>Page not found</h2><Link to="/">Back to trips</Link></div>} />
            </Routes>
            <div className="footer">Bus Booking · demo project · trips, prices and buses shown are demo data</div>
            <Toast toast={toast} onDone={() => setToast(null)} />
        </Ctx.Provider>
    );
}
