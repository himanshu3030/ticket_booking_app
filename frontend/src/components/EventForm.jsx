import { useEffect, useState } from "react";
import * as api from "../api";
import {
  CATEGORIES,
  categoryLabel,
  centsToRupees,
  rupeesToCents,
  toLocalInput,
} from "../lib/format";
import { Button, ErrorNote, Field, inputClass } from "./ui";

function buildInitialState(event) {
  if (!event) {
    return {
      code: "",
      category: "concert",
      name: "",
      venue: "",
      startsAt: "",
      priceRupees: "",
      seatsAvailable: "",
    };
  }
  return {
    code: event.code,
    category: event.category,
    name: event.name,
    venue: event.venue,
    startsAt: toLocalInput(event.startsAt),
    priceRupees: String(centsToRupees(event.priceCents)),
    seatsAvailable: String(event.seatsAvailable),
  };
}

export default function EventForm({ initialEvent = null, onCancel, onSuccess }) {
  const isEdit = Boolean(initialEvent);
  const [form, setForm] = useState(() => buildInitialState(initialEvent));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(buildInitialState(initialEvent));
    setError("");
    setBusy(false);
  }, [initialEvent]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) {
      return;
    }

    const parsedDate = new Date(form.startsAt);
    if (!form.startsAt || Number.isNaN(parsedDate.getTime())) {
      setError("Please enter a valid date and time");
      return;
    }

    const priceNum = Number(form.priceRupees);
    const seatsNum = Number(form.seatsAvailable);
    if (form.priceRupees.trim() === "" || Number.isNaN(priceNum) || priceNum < 0) {
      setError("Ticket price must be 0 or greater");
      return;
    }
    if (
      form.seatsAvailable.trim() === "" ||
      !Number.isInteger(seatsNum) ||
      seatsNum < 0
    ) {
      setError("Seats available must be a whole number of 0 or more");
      return;
    }

    const payload = {
      code: form.code.trim(),
      category: form.category,
      name: form.name.trim(),
      venue: form.venue.trim(),
      startsAt: parsedDate.toISOString(),
      priceCents: rupeesToCents(priceNum),
      seatsAvailable: seatsNum,
    };

    setError("");
    setBusy(true);
    try {
      const saved = isEdit
        ? await api.updateEvent(initialEvent.id, payload)
        : await api.createEvent(payload);
      onSuccess(saved, isEdit);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ErrorNote message={error} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="event-code"
          label="Event code"
          hint="Must be unique (e.g. CONC-2026-01)"
        >
          <input
            id="event-code"
            type="text"
            required
            maxLength={30}
            value={form.code}
            onChange={(e) => updateField("code", e.target.value)}
            aria-describedby="event-code-hint"
            placeholder="CONC-2026-01"
            className={inputClass}
          />
        </Field>

        <Field id="event-category" label="Category">
          <select
            id="event-category"
            value={form.category}
            onChange={(e) => updateField("category", e.target.value)}
            className={inputClass}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {categoryLabel(cat)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field id="event-name" label="Event name">
        <input
          id="event-name"
          type="text"
          required
          maxLength={120}
          value={form.name}
          onChange={(e) => updateField("name", e.target.value)}
          placeholder="Neon Nights Live"
          className={inputClass}
        />
      </Field>

      <Field id="event-venue" label="Venue">
        <input
          id="event-venue"
          type="text"
          required
          maxLength={120}
          value={form.venue}
          onChange={(e) => updateField("venue", e.target.value)}
          placeholder="Skyline Amphitheatre"
          className={inputClass}
        />
      </Field>

      <Field id="event-starts-at" label="Date and time">
        <input
          id="event-starts-at"
          type="datetime-local"
          required
          value={form.startsAt}
          onChange={(e) => updateField("startsAt", e.target.value)}
          className={inputClass}
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="event-price"
          label="Ticket price (₹)"
          hint="Enter 0 for a free event"
        >
          <input
            id="event-price"
            type="number"
            required
            min="0"
            step="0.01"
            value={form.priceRupees}
            onChange={(e) => updateField("priceRupees", e.target.value)}
            aria-describedby="event-price-hint"
            placeholder="499"
            className={inputClass}
          />
        </Field>

        <Field id="event-seats" label="Seats available">
          <input
            id="event-seats"
            type="number"
            required
            min="0"
            step="1"
            value={form.seatsAvailable}
            onChange={(e) => updateField("seatsAvailable", e.target.value)}
            placeholder="100"
            className={inputClass}
          />
        </Field>
      </div>

      <div className="flex flex-col-reverse gap-2.5 border-t border-ink/10 pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy
            ? isEdit
              ? "Saving..."
              : "Creating..."
            : isEdit
              ? "Save changes"
              : "Create event"}
        </Button>
      </div>
    </form>
  );
}
