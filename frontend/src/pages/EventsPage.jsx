import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as api from "../api";
import BookModal from "../components/BookModal";
import EventCard from "../components/EventCard";
import {
  Button,
  EmptyState,
  ErrorNote,
  Field,
  Spinner,
  inputClass,
} from "../components/ui";
import { CATEGORIES, categoryLabel, rupeesToCents } from "../lib/format";
import { useToast } from "../toast";

export const INITIAL_FILTERS = {
  name: "",
  venue: "",
  category: "",
  from: "",
  to: "",
  minPrice: "",
  maxPrice: "",
};

function parseLocalDayBoundary(dateStr, endOfDay) {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return null;
  }
  const [year, month, day] = parts;
  const date = endOfDay
    ? new Date(year, month - 1, day, 23, 59, 59, 999)
    : new Date(year, month - 1, day, 0, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Converts UI filter values into the API search query object, omitting empty fields.
 */
export function toQuery(filters) {
  const query = {};

  const name = filters.name?.trim();
  if (name) {
    query.name = name;
  }

  const venue = filters.venue?.trim();
  if (venue) {
    query.venue = venue;
  }

  if (filters.category) {
    query.category = filters.category;
  }

  if (filters.from) {
    const iso = parseLocalDayBoundary(filters.from, false);
    if (iso) {
      query.from = iso;
    }
  }

  if (filters.to) {
    const iso = parseLocalDayBoundary(filters.to, true);
    if (iso) {
      query.to = iso;
    }
  }

  const minRaw = String(filters.minPrice ?? "").trim();
  if (minRaw !== "" && Number.isFinite(Number(minRaw)) && Number(minRaw) >= 0) {
    query.minPriceCents = rupeesToCents(minRaw);
  }

  const maxRaw = String(filters.maxPrice ?? "").trim();
  if (maxRaw !== "" && Number.isFinite(Number(maxRaw)) && Number(maxRaw) >= 0) {
    query.maxPriceCents = rupeesToCents(maxRaw);
  }

  return query;
}

export default function EventsPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);
  const hasMountedRef = useRef(false);
  const { showToast } = useToast();

  const query = useMemo(() => toQuery(filters), [filters]);
  const hasActiveFilters = Object.keys(query).length > 0;

  const fetchEvents = useCallback(async (activeQuery) => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError("");

    try {
      const data =
        Object.keys(activeQuery).length > 0
          ? await api.searchEvents(activeQuery)
          : await api.listEvents();

      if (requestId === requestIdRef.current) {
        // Show newest-created events first while keeping backend API sorted by startsAt per spec.
        setEvents([...data].sort((a, b) => b.id - a.id));
      }
    } catch (err) {
      if (requestId === requestIdRef.current) {
        setError(err.message);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      fetchEvents(query);
      return undefined;
    }

    const timer = setTimeout(() => {
      fetchEvents(query);
    }, 250);

    return () => clearTimeout(timer);
  }, [fetchEvents, query]);

  function updateFilter(field, value) {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  function clearAllFilters() {
    setFilters(INITIAL_FILTERS);
  }

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Upcoming events
        </h1>
        <p className="text-sm text-ink/70">
          Choose an upcoming show, conference, match, or play to reserve your
          seats.
        </p>
      </div>

      {/* Search & filter controls */}
      <div className="space-y-4 rounded-2xl border border-ink/12 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field id="filter-name" label="Search by event name">
              <input
                id="filter-name"
                type="search"
                value={filters.name}
                onChange={(e) => updateFilter("name", e.target.value)}
                placeholder="e.g. Neon Nights, Architecture Summit..."
                className={inputClass}
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              aria-expanded={filtersOpen}
              aria-controls="event-filters-panel"
              onClick={() => setFiltersOpen((open) => !open)}
            >
              {filtersOpen ? "Hide filters" : "Filters"}
            </Button>

            {hasActiveFilters ? (
              <Button variant="ghost" onClick={clearAllFilters}>
                Clear all filters
              </Button>
            ) : null}
          </div>
        </div>

        {filtersOpen ? (
          <div
            id="event-filters-panel"
            className="grid grid-cols-1 gap-4 border-t border-ink/10 pt-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <Field id="filter-venue" label="Venue">
              <input
                id="filter-venue"
                type="text"
                value={filters.venue}
                onChange={(e) => updateFilter("venue", e.target.value)}
                placeholder="e.g. National Stadium"
                className={inputClass}
              />
            </Field>

            <Field id="filter-category" label="Category">
              <select
                id="filter-category"
                value={filters.category}
                onChange={(e) => updateFilter("category", e.target.value)}
                className={inputClass}
              >
                <option value="">All categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {categoryLabel(cat)}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field id="filter-from" label="From date">
                <input
                  id="filter-from"
                  type="date"
                  value={filters.from}
                  onChange={(e) => updateFilter("from", e.target.value)}
                  className={inputClass}
                />
              </Field>

              <Field id="filter-to" label="To date">
                <input
                  id="filter-to"
                  type="date"
                  value={filters.to}
                  onChange={(e) => updateFilter("to", e.target.value)}
                  className={inputClass}
                />
              </Field>
            </div>

            <Field id="filter-min-price" label="Min price (₹)">
              <input
                id="filter-min-price"
                type="number"
                min="0"
                step="1"
                value={filters.minPrice}
                onChange={(e) => updateFilter("minPrice", e.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </Field>

            <Field id="filter-max-price" label="Max price (₹)">
              <input
                id="filter-max-price"
                type="number"
                min="0"
                step="1"
                value={filters.maxPrice}
                onChange={(e) => updateFilter("maxPrice", e.target.value)}
                placeholder="5000"
                className={inputClass}
              />
            </Field>
          </div>
        ) : null}
      </div>

      {loading ? <Spinner label="Loading upcoming events..." /> : null}

      {!loading && error ? (
        <div className="space-y-3">
          <ErrorNote message={error} />
          <Button variant="secondary" onClick={() => fetchEvents(query)}>
            Try again
          </Button>
        </div>
      ) : null}

      {!loading && !error && events.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            title="No events match your filters"
            description="Try widening your search, date range, or price limits."
            action={
              <Button variant="secondary" onClick={clearAllFilters}>
                Clear all filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            title="No upcoming events"
            description="There are no scheduled events right now. Check back soon."
          />
        )
      ) : null}

      {!loading && !error && events.length > 0 ? (
        <div className="space-y-4">
          <p className="text-sm font-medium text-ink/70" aria-live="polite">
            {events.length} {events.length === 1 ? "event" : "events"}{" "}
            {hasActiveFilters ? "matching your filters" : "upcoming"}
          </p>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBook={(ev) => setSelectedEvent(ev)}
              />
            ))}
          </div>
        </div>
      ) : null}

      <BookModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onSuccess={(tickets) => {
          const name = selectedEvent?.name ?? "event";
          setSelectedEvent(null);
          showToast(`Booked ${tickets} ticket(s) for ${name}`);
          fetchEvents(query);
        }}
      />
    </section>
  );
}
