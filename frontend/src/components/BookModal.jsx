import { useEffect, useState } from "react";
import * as api from "../api";
import { formatDateTime, formatMoney } from "../lib/format";
import Modal from "./Modal";
import { Button, ErrorNote } from "./ui";

export default function BookModal({ event, onClose, onSuccess }) {
  const [rawTickets, setRawTickets] = useState("1");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRawTickets("1");
    setError("");
    setBusy(false);
  }, [event]);

  if (!event) {
    return null;
  }

  const trimmed = rawTickets.trim();
  const parsed = trimmed === "" ? NaN : Number(trimmed);
  const isValid =
    Number.isInteger(parsed) && parsed >= 1 && parsed <= event.seatsAvailable;
  const numericForStepper = Number.isInteger(parsed)
    ? Math.min(Math.max(parsed, 1), event.seatsAvailable)
    : 1;

  function stepBy(delta) {
    const next = Math.min(
      Math.max(numericForStepper + delta, 1),
      event.seatsAvailable
    );
    setRawTickets(String(next));
    setError("");
  }

  function handleInputChange(e) {
    const nextRaw = e.target.value;
    if (nextRaw === "") {
      setRawTickets("");
      return;
    }
    const num = Number(nextRaw);
    if (!Number.isNaN(num) && num > event.seatsAvailable) {
      setRawTickets(String(event.seatsAvailable));
      return;
    }
    setRawTickets(nextRaw);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isValid || busy) {
      return;
    }

    setError("");
    setBusy(true);
    try {
      const booking = await api.bookEvent(event.id, parsed);
      onSuccess(parsed, booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const totalCents = isValid ? event.priceCents * parsed : 0;

  return (
    <Modal open={Boolean(event)} title={`Book ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-xl border border-ink/10 bg-paper/60 px-4 py-3 text-sm">
          <p className="font-medium text-ink">{event.venue}</p>
          <p className="mt-0.5 text-ink/70">{formatDateTime(event.startsAt)}</p>
        </div>

        <ErrorNote message={error} />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="ticket-count"
              className="text-sm font-medium text-ink"
            >
              Number of tickets
            </label>
            <span className="text-xs font-medium text-ink/65">
              {event.seatsAvailable} available
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              aria-label="Decrease tickets"
              disabled={busy || (isValid ? parsed <= 1 : true)}
              onClick={() => stepBy(-1)}
              className="w-11 px-0"
            >
              -
            </Button>

            <input
              id="ticket-count"
              type="number"
              min={1}
              max={event.seatsAvailable}
              step={1}
              value={rawTickets}
              onChange={handleInputChange}
              disabled={busy}
              className="w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-center font-display text-base font-bold text-ink focus:border-indigo focus:outline-none"
            />

            <Button
              variant="secondary"
              aria-label="Increase tickets"
              disabled={busy || (isValid ? parsed >= event.seatsAvailable : false)}
              onClick={() => stepBy(1)}
              className="w-11 px-0"
            >
              +
            </Button>
          </div>
        </div>

        <div className="flex items-baseline justify-between border-t border-ink/10 pt-4">
          <span className="text-sm text-ink/70">
            {isValid
              ? `${parsed} × ${formatMoney(event.priceCents)}`
              : "Enter a valid ticket count"}
          </span>
          <span className="font-display text-2xl font-bold text-ink">
            {isValid ? formatMoney(totalCents) : "—"}
          </span>
        </div>

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={!isValid || busy}>
            {busy ? "Booking..." : "Confirm booking"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
