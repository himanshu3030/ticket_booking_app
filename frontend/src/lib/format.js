const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

const monthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
});

const dayFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
});

export const CATEGORIES = ["concert", "conference", "sports", "theatre"];

const CATEGORY_LABELS = {
  concert: "Concert",
  conference: "Conference",
  sports: "Sports",
  theatre: "Theatre",
};

export const categoryColors = {
  concert: "bg-indigo/10 text-indigo border-indigo/25",
  conference: "bg-teal/10 text-teal-text border-teal/25",
  sports: "bg-marigold/15 text-ink border-marigold/40",
  theatre: "bg-coral/10 text-coral-text border-coral/25",
};

export function categoryLabel(category) {
  return CATEGORY_LABELS[category] ?? category;
}

export function formatMoney(cents) {
  if (cents === 0) {
    return "Free";
  }
  return inrFormatter.format(cents / 100);
}

export function formatDateTime(iso) {
  return dateTimeFormatter.format(new Date(iso));
}

export function monthShort(iso) {
  return monthFormatter.format(new Date(iso));
}

export function dayNumber(iso) {
  return dayFormatter.format(new Date(iso));
}

export function timeOnly(iso) {
  return timeFormatter.format(new Date(iso));
}

export function hasStarted(iso, now = Date.now()) {
  return new Date(iso).getTime() <= now;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

/**
 * Formats an ISO timestamp into the local YYYY-MM-DDTHH:mm string expected by <input type="datetime-local">.
 */
export function toLocalInput(iso) {
  const date = new Date(iso);
  return (
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  );
}

export function rupeesToCents(rupees) {
  // Round after scaling to avoid IEEE-754 float drift such as (0.1 + 0.2) * 100.
  return Math.round(Number(rupees) * 100);
}

export function centsToRupees(cents) {
  return Number(cents) / 100;
}
