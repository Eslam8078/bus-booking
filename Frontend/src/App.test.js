import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SeatMap from "./components/SeatMap";
import TripCard from "./components/TripCard";
import { duration, egp, time } from "./format";
import App from "./App";

test("format helpers", () => {
    expect(duration(200)).toBe("3h 20m");
    expect(duration(120)).toBe("2h");
    expect(egp(1500)).toBe("1,500 EGP");
    expect(time("2026-12-01 09:30:00")).toBe("09:30");
});

test("seat map: taken seats are disabled, free seats toggle", () => {
    const onToggle = jest.fn();
    render(<SeatMap capacity={12} taken={[2]} selected={[5]} onToggle={onToggle} />);
    expect(screen.getAllByRole("button")).toHaveLength(12);
    expect(screen.getByTestId("seat-2")).toBeDisabled();
    expect(screen.getByTestId("seat-5")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("seat-3"));
    expect(onToggle).toHaveBeenCalledWith(3);
    fireEvent.click(screen.getByTestId("seat-2"));
    expect(onToggle).toHaveBeenCalledTimes(1);
});

test("seat map handles a capacity that is not a multiple of 4", () => {
    render(<SeatMap capacity={10} onToggle={() => {}} />);
    expect(screen.getAllByRole("button")).toHaveLength(10);
});

const trip = { code: "T1", source: "CAI", destination: "ALEX", source_name: "Cairo", destination_name: "Alexandria", start_datetime: "2026-12-01 09:00:00", end_datetime: "2026-12-01 12:00:00", duration_minutes: 180, bus: "bus1", model: "Volvo", price: 120, available: 10, capacity: 40, taken: 30 };

test("trip card shows route, price and a booking link", () => {
    render(<MemoryRouter><TripCard t={trip} /></MemoryRouter>);
    expect(screen.getByText("Cairo")).toBeInTheDocument();
    expect(screen.getByText("3h")).toBeInTheDocument();
    expect(screen.getByText("120 EGP")).toBeInTheDocument();
    expect(screen.getByText("Choose seats").closest("a")).toHaveAttribute("href", "/trips/T1");
});

test("sold out trip cannot be booked", () => {
    render(<MemoryRouter><TripCard t={{ ...trip, available: 0 }} /></MemoryRouter>);
    expect(screen.getAllByText("Sold out").length).toBeGreaterThan(0);
    expect(screen.queryByText("Choose seats")).toBeNull();
});

test("login shows the server's friendly error, not a crash", async () => {
    localStorage.clear();
    global.fetch = jest.fn((url) => {
        if (String(url).endsWith("/auth/login")) return Promise.resolve({ ok: false, status: 401, json: () => Promise.resolve({ error: "Incorrect email or password" }) });
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
    });
    render(<MemoryRouter initialEntries={["/login"]}><App /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "nobody@test.com" } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "Whatever1" } });
    fireEvent.submit(screen.getByLabelText(/email/i).closest("form"));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Incorrect email or password"));
});
