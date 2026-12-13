import {
  categoryColors,
  categoryLabel,
  dayNumber,
  formatMoney,
  hasStarted,
  monthShort,
  timeOnly,
} from "../lib/format";
import { Button } from "./ui";

/**
 * Determines the booking button label and disabled state.
 * "Event started" takes priority over "Sold out".
 */
export function bookingState(event, now = Date.now()) {
  if (hasStarted(event.startsAt, now)) {
    return { disabled: true, label: "Event started" };
  }
  if (event.seatsAvailable <= 0) {
    return { disabled: true, label: "Sold out" };
  }
  return { disabled: false, label: "Book tickets" };
}

function seatsCopy(seatsAvailable) {
  if (seatsAvailable <= 0) {
    return { text: "No seats left", className: "text-coral font-medium" };
  }
  if (seatsAvailable <= 10) {
    return {
      text: `Only ${seatsAvailable} left`,
      className: "text-coral font-semibold",
    };
  }
  return {
    text: `${seatsAvailable} seats left`,
    className: "text-ink/70",
  };
}

export default function EventCard({ event, onBook }) {
  const state = bookingState(event);
  const seats = seatsCopy(event.seatsAvailable);
  const soldOutOrStarted = state.disabled;

  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-2xl border border-ink/12 bg-white sm:flex-row ${
        soldOutOrStarted ? "opacity-85" : ""
      }`}
    >
      {/* Left section: event details & action */}
      <div className="flex flex-1 flex-col justify-between gap-5 p-5 sm:p-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                categoryColors[event.category] ??
                "border-ink/15 bg-paper text-ink"
              }`}
            >
              {categoryLabel(event.category)}
            </span>
            <span className={`text-xs ${seats.className}`}>{seats.text}</span>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold leading-snug text-ink">
              {event.name}
            </h2>
            <p className="mt-0.5 text-sm text-ink/70">{event.venue}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="font-display text-xl font-bold text-ink">
            {formatMoney(event.priceCents)}
          </p>

          <Button
            variant={state.disabled ? "secondary" : "primary"}
            disabled={state.disabled}
            onClick={() => onBook?.(event)}
            aria-label={`${state.label} for ${event.name}`}
          >
            {state.label}
          </Button>
        </div>
      </div>

      {/* Tear-off perforation & date stub */}
      <div className="relative flex items-center justify-between border-t border-dashed border-ink/20 bg-paper/45 px-5 py-4 sm:w-36 sm:shrink-0 sm:flex-col sm:justify-center sm:border-t-0 sm:border-l sm:px-4 sm:py-5 sm:text-center">
        {/* Half-circle ticket notches punched out of the perforation line */}
        <span
          aria-hidden="true"
          className="absolute -top-2.5 -left-2.5 h-5 w-5 rounded-full border border-ink/12 bg-paper sm:-top-2.5 sm:-left-2.5"
        />
        <span
          aria-hidden="true"
          className="absolute -top-2.5 -right-2.5 h-5 w-5 rounded-full border border-ink/12 bg-paper sm:top-auto sm:-bottom-2.5 sm:-left-2.5 sm:right-auto"
        />

        <div className="flex items-baseline gap-2 sm:flex-col sm:items-center sm:gap-0">
          <span className="text-sm font-semibold text-indigo">
            {monthShort(event.startsAt)}
          </span>
          <span className="font-display text-3xl font-extrabold leading-none tracking-tight text-ink sm:mt-1">
            {dayNumber(event.startsAt)}
          </span>
        </div>

        <span className="text-xs font-medium text-ink/70 sm:mt-2">
          {timeOnly(event.startsAt)}
        </span>
      </div>
    </article>
  );
}
