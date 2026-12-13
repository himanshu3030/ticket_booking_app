import { useCallback, useEffect, useState } from "react";
import * as api from "../api";
import EventForm from "../components/EventForm";
import Modal from "../components/Modal";
import {
  Button,
  EmptyState,
  ErrorNote,
  Field,
  Spinner,
  inputClass,
} from "../components/ui";
import {
  categoryColors,
  categoryLabel,
  formatDateTime,
  formatMoney,
} from "../lib/format";
import { useToast } from "../toast";

function AddSeatsModal({ event, onClose, onSuccess }) {
  const [rawSeats, setRawSeats] = useState("25");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRawSeats("25");
    setError("");
    setBusy(false);
  }, [event]);

  if (!event) {
    return null;
  }

  const parsed = rawSeats.trim() === "" ? NaN : Number(rawSeats);
  const isValid = Number.isInteger(parsed) && parsed >= 1;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isValid || busy) {
      return;
    }

    setError("");
    setBusy(true);
    try {
      await api.addSeats(event.id, parsed);
      onSuccess(parsed);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(event)} title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-ink/75">
          Currently available:{" "}
          <strong className="font-semibold text-ink">
            {event.seatsAvailable} seat(s)
          </strong>
        </p>

        <ErrorNote message={error} />

        <Field id="add-seats-count" label="Seats to add">
          <input
            id="add-seats-count"
            type="number"
            required
            min={1}
            step={1}
            value={rawSeats}
            onChange={(e) => setRawSeats(e.target.value)}
            disabled={busy}
            className={inputClass}
          />
        </Field>

        <div className="flex flex-col-reverse gap-2.5 border-t border-ink/10 pt-4 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={!isValid || busy}>
            {busy ? "Adding..." : "Add seats"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function DeleteEventModal({ event, onClose, onSuccess }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setError("");
    setBusy(false);
  }, [event]);

  if (!event) {
    return null;
  }

  async function handleConfirm() {
    if (busy) {
      return;
    }

    setError("");
    setBusy(true);
    try {
      await api.deleteEvent(event.id);
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(event)} title="Delete event" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-ink/80">
          Delete{" "}
          <strong className="font-semibold text-ink">{event.name}</strong> (
          <span className="font-mono text-xs">{event.code}</span>)? Any existing
          bookings for this event will be permanently removed as well.
        </p>

        <ErrorNote message={error} />

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Keep event
          </Button>
          <Button variant="danger" onClick={handleConfirm} disabled={busy}>
            {busy ? "Deleting..." : "Delete event"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default function AdminPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formState, setFormState] = useState({ open: false, event: null });
  const [seatsEvent, setSeatsEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { showToast } = useToast();

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.listEvents();
      // Show newest-created events first while keeping backend API sorted by startsAt per spec.
      setEvents([...data].sort((a, b) => b.id - a.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            Manage events
          </h1>
          <p className="text-sm text-ink/70">
            Create upcoming events, update details, top up seats, or remove
            listings.
          </p>
        </div>

        <Button onClick={() => setFormState({ open: true, event: null })}>
          Add event
        </Button>
      </div>

      {loading ? <Spinner label="Loading events..." /> : null}

      {!loading && error ? (
        <div className="space-y-3">
          <ErrorNote message={error} />
          <Button variant="secondary" onClick={loadEvents}>
            Try again
          </Button>
        </div>
      ) : null}

      {!loading && !error && events.length === 0 ? (
        <EmptyState
          title="No upcoming events"
          description="Create your first event so users can start booking tickets."
          action={
            <Button onClick={() => setFormState({ open: true, event: null })}>
              Add event
            </Button>
          }
        />
      ) : null}

      {!loading && !error && events.length > 0 ? (
        <div className="space-y-3">
          {events.map((event) => (
            <article
              key={event.id}
              className="flex flex-col gap-4 rounded-2xl border border-ink/12 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-paper px-2 py-0.5 font-mono text-xs font-medium text-ink/80">
                    {event.code}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      categoryColors[event.category] ??
                      "border-ink/15 bg-paper text-ink"
                    }`}
                  >
                    {categoryLabel(event.category)}
                  </span>
                </div>

                <h2 className="font-display text-xl font-bold text-ink">
                  {event.name}
                </h2>
                <p className="text-sm text-ink/75">
                  {event.venue} ·{" "}
                  <time dateTime={event.startsAt}>
                    {formatDateTime(event.startsAt)}
                  </time>
                </p>
                <p className="text-sm font-medium tabular-nums text-ink">
                  {formatMoney(event.priceCents)} ·{" "}
                  <span
                    className={
                      event.seatsAvailable <= 10
                        ? "font-semibold text-coral-text"
                        : "text-ink/75"
                    }
                  >
                    {event.seatsAvailable} seats left
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center">
                <Button
                  variant="secondary"
                  onClick={() => setSeatsEvent(event)}
                  aria-label={`Add seats to ${event.name}`}
                >
                  Add seats
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setFormState({ open: true, event })}
                  aria-label={`Edit ${event.name}`}
                >
                  Edit
                </Button>
                <Button
                  variant="danger"
                  onClick={() => setDeleteTarget(event)}
                  aria-label={`Delete ${event.name}`}
                >
                  Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      <Modal
        open={formState.open}
        title={formState.event ? `Edit ${formState.event.name}` : "Add event"}
        onClose={() => setFormState({ open: false, event: null })}
      >
        <EventForm
          initialEvent={formState.event}
          onCancel={() => setFormState({ open: false, event: null })}
          onSuccess={(saved, isEdit) => {
            setFormState({ open: false, event: null });
            showToast(
              isEdit
                ? `Updated event ${saved.name}`
                : `Created event ${saved.name}`
            );
            loadEvents();
          }}
        />
      </Modal>

      <AddSeatsModal
        event={seatsEvent}
        onClose={() => setSeatsEvent(null)}
        onSuccess={(added) => {
          const name = seatsEvent?.name ?? "event";
          setSeatsEvent(null);
          showToast(`Added ${added} seat(s) to ${name}`);
          loadEvents();
        }}
      />

      <DeleteEventModal
        event={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onSuccess={() => {
          const name = deleteTarget?.name ?? "event";
          setDeleteTarget(null);
          showToast(`Deleted event ${name}`);
          loadEvents();
        }}
      />
    </section>
  );
}
