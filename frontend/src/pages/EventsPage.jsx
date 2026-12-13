import { useCallback, useEffect, useState } from "react";
import * as api from "../api";
import EventCard from "../components/EventCard";
import { Button, EmptyState, ErrorNote, Spinner } from "../components/ui";

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.listEvents();
      setEvents(data);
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
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Upcoming events
        </h1>
        <p className="text-sm text-ink/70">
          Choose an upcoming show, conference, match, or play to reserve your
          seats.
        </p>
      </div>

      {loading ? <Spinner label="Loading upcoming events..." /> : null}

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
          description="There are no scheduled events right now. Check back soon."
        />
      ) : null}

      {!loading && !error && events.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={() => {}}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
