const isLocal = typeof window !== "undefined" && window.location.hostname === "localhost";
export const API = process.env.REACT_APP_API_URL || (isLocal ? "http://localhost:4001" : "https://bus-booking-api.vercel.app");

export const getUser = () => {
    try { return JSON.parse(localStorage.getItem("bb_user")); } catch { return null; }
};
export const saveUser = (u) => (u ? localStorage.setItem("bb_user", JSON.stringify(u)) : localStorage.removeItem("bb_user"));

export async function api(path, { method = "GET", body } = {}) {
    const user = getUser();
    let res;
    try {
        res = await fetch(API + path, {
            method,
            headers: { "Content-Type": "application/json", ...(user ? { token: user.token } : {}) },
            body: body ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new Error("Can't reach the server. Check your connection and try again.");
    }
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    if (!res.ok) {
        if (res.status === 401 && user && path !== "/auth/login") { saveUser(null); window.dispatchEvent(new Event("bb-logout")); }
        throw new Error((data && (data.error || (data.errors && data.errors[0] && data.errors[0].msg))) || "Something went wrong");
    }
    return data;
}

export const qs = (o) => {
    const p = new URLSearchParams();
    Object.entries(o).forEach(([k, v]) => { if (v !== "" && v !== undefined && v !== null) p.set(k, v); });
    const s = p.toString();
    return s ? "?" + s : "";
};
