import React, { useEffect } from "react";

export function Toast({ toast, onDone }) {
    useEffect(() => {
        if (!toast) return undefined;
        const t = setTimeout(onDone, 3500);
        return () => clearTimeout(t);
    }, [toast, onDone]);
    if (!toast) return null;
    return <div className={`toast${toast.err ? " err" : ""}`} role="status">{toast.msg}</div>;
}

export const Skeletons = ({ n = 3 }) => <>{Array.from({ length: n }, (_, i) => <div className="skeleton" key={i} />)}</>;

export const Empty = ({ icon = "🚌", title, children }) => (
    <div className="empty card"><div className="big">{icon}</div><h3>{title}</h3><div>{children}</div></div>
);

export function Modal({ title, onClose, children }) {
    return (
        <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="modal" role="dialog" aria-label={title}>
                <h3>{title}</h3>
                {children}
            </div>
        </div>
    );
}

export const Field = ({ label, children }) => <label className="field"><span>{label}</span>{children}</label>;
