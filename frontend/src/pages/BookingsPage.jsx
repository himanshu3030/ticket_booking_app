import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as api from "../api";
import Modal from "../components/Modal";
import { Button, EmptyState, ErrorNote, Spinner } from "../components/ui";
import { categoryColors, categoryLabel, formatDateTime, formatMoney } from "../lib/format";
import { useToast } from "../toast";

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [cancelError, setCancelError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const { showToast } = useToast();

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.myBookings();
      setBookings(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  function openCancelDialog(booking) {
    setBookingToCancel(booking);
    setCancelError("");
    setCancelling(false);
  }

  function closeCancelDialog() {
    if (cancelling) {
      return;
    }
    setBookingToCancel(null);
    setCancelError("");
  }

  async function confirmCancel() {
    if (!bookingToCancel || cancelling) {
      return;
    }

    setCancelError("");
    setCancelling(true);
    try {
      await api.cancelBooking(bookingToCancel.id);
      const eventName = bookingToCancel.event.name;
      setBookingToCancel(null);
      showToast(`Cancelled booking for ${eventName}`);
      await loadBookings();
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancelling(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          My bookings
        </h1>
        <p className="text-sm text-ink/70">
          Review your confirmed passes and cancel upcoming bookings if plans
          change.
        </p>
      </div>

      {loading ? <Spinner label="Loading your bookings..." /> : null}

      {!loading && error ? (
        <div className="space-y-3">
          <ErrorNote message={error} />
          <Button variant="secondary" onClick={loadBookings}>
            Try again
          </Button>
        </div>
      ) : null}

      {!loading && !error && bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="You haven't booked any tickets yet. Browse upcoming events to reserve your spot."
          action={
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-lg bg-indigo px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo/90"
            >
              Browse upcoming events
            </Link>
          }
        />
      ) : null}

      {!loading && !error && bookings.length > 0 ? (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isCancelled = booking.status === "cancelled";

            return (
              <article
                key={booking.id}
                className={`rounded-2xl border border-ink/12 bg-white p-5 transition-opacity sm:p-6 ${
                  isCancelled ? "opacity-65" : ""
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          categoryColors[booking.event.category] ??
                          "border-ink/15 bg-paper text-ink"
                        }`}
                      >
                        {categoryLabel(booking.event.category)}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          isCancelled
                            ? "border-ink/15 bg-paper text-ink/75"
                            : "border-teal/30 bg-teal/10 text-teal-text"
                        }`}
                      >
                        {isCancelled ? "Cancelled" : "Confirmed"}
                      </span>
                    </div>

                    <div>
                      <h2 className="font-display text-xl font-bold text-ink">
                        {booking.event.name}
                      </h2>
                      <p className="mt-0.5 text-sm text-ink/75">
                        {booking.event.venue} ·{" "}
                        <time dateTime={booking.event.startsAt}>
                          {formatDateTime(booking.event.startsAt)}
                        </time>
                      </p>
                    </div>
                  </div>

                  {booking.canCancel ? (
                    <Button
                      variant="danger"
                      onClick={() => openCancelDialog(booking)}
                      aria-label={`Cancel booking for ${booking.event.name}`}
                      className="shrink-0"
                    >
                      Cancel booking
                    </Button>
                  ) : null}
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-ink/10 pt-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-ink/70">Tickets</dt>
                    <dd className="mt-0.5 font-display font-bold tabular-nums text-ink">
                      {booking.tickets}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink/70">Total paid</dt>
                    <dd className="mt-0.5 font-display font-bold tabular-nums text-ink">
                      {formatMoney(booking.totalPriceCents)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink/70">Booked on</dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      <time dateTime={booking.bookedAt}>
                        {formatDateTime(booking.bookedAt)}
                      </time>
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      ) : null}

      <Modal
        open={Boolean(bookingToCancel)}
        title="Cancel booking"
        onClose={closeCancelDialog}
      >
        {bookingToCancel ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink/80">
              Cancel your booking of{" "}
              <strong className="font-semibold text-ink">
                {bookingToCancel.tickets} ticket(s)
              </strong>{" "}
              for{" "}
              <strong className="font-semibold text-ink">
                {bookingToCancel.event.name}
              </strong>
              ? The seats will be returned to the event immediately.
            </p>

            <ErrorNote message={cancelError} />

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={closeCancelDialog}
                disabled={cancelling}
              >
                Keep booking
              </Button>
              <Button
                variant="danger"
                onClick={confirmCancel}
                disabled={cancelling}
              >
                {cancelling ? "Cancelling..." : "Cancel booking"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
