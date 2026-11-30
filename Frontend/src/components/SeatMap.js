import React from "react";

// 2 + 2 layout. Seat numbers go 1..capacity row by row, the way they are printed on a real ticket.
export default function SeatMap({ capacity, taken = [], selected = [], onToggle }) {
    const rows = [];
    for (let i = 1; i <= capacity; i += 4) rows.push([i, i + 1, null, i + 2, i + 3]);
    const cell = (n, k) => {
        if (n === null) return <span key={k} className="gap" />;
        if (n > capacity) return <span key={k} />;
        const isTaken = taken.includes(n);
        const isSel = selected.includes(n);
        return (
            <button
                key={k}
                type="button"
                data-testid={`seat-${n}`}
                className={`seat${isTaken ? " taken" : ""}${isSel ? " sel" : ""}`}
                disabled={isTaken}
                aria-pressed={isSel}
                aria-label={`Seat ${n}${isTaken ? " taken" : ""}`}
                onClick={() => onToggle(n)}
            >
                {n}
            </button>
        );
    };
    return (
        <div>
            <div className="bus">
                <div className="front"><span>FRONT</span><span>Driver 🚌</span></div>
                <div className="rows">
                    {rows.map((r, i) => <div className="srow" key={i}>{r.map((n, k) => cell(n, k))}</div>)}
                </div>
            </div>
            <div className="legend">
                <span><i style={{ background: "#e9f2fc", border: "2px solid #bcd0e6" }} />Free</span>
                <span><i style={{ background: "#f59e0b" }} />Yours</span>
                <span><i style={{ background: "#d7dde5" }} />Taken</span>
            </div>
        </div>
    );
}
