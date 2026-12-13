import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  categoryColors,
  categoryLabel,
  centsToRupees,
  dayNumber,
  formatDateTime,
  formatMoney,
  hasStarted,
  monthShort,
  rupeesToCents,
  timeOnly,
  toLocalInput,
} from "./format";

describe("formatMoney", () => {
  it('returns "Free" when cents is 0', () => {
    expect(formatMoney(0)).toBe("Free");
  });

  it("formats INR amounts in en-IN with no decimals", () => {
    expect(formatMoney(49900)).toBe("₹499");
    expect(formatMoney(125000)).toBe("₹1,250");
  });
});

describe("rupeesToCents and centsToRupees", () => {
  it("avoids floating-point drift when converting rupees to cents", () => {
    expect(rupeesToCents(0.1 + 0.2)).toBe(30);
    expect(rupeesToCents(19.99)).toBe(1999);
    expect(rupeesToCents("499")).toBe(49900);
    expect(rupeesToCents(0)).toBe(0);
  });

  it("converts cents back to rupees cleanly", () => {
    expect(centsToRupees(49900)).toBe(499);
    expect(centsToRupees(30)).toBe(0.3);
    expect(centsToRupees(0)).toBe(0);
  });
});

describe("hasStarted", () => {
  const now = new Date("2026-12-20T18:00:00.000Z").getTime();

  it("returns true when event start time is before or equal to now", () => {
    expect(hasStarted("2026-12-20T17:59:59.000Z", now)).toBe(true);
    expect(hasStarted("2026-12-20T18:00:00.000Z", now)).toBe(true);
  });

  it("returns false when event start time is in the future", () => {
    expect(hasStarted("2026-12-20T18:00:01.000Z", now)).toBe(false);
  });
});

describe("date helpers and toLocalInput", () => {
  it("formats readable date, month, day number, and time in en-IN", () => {
    const iso = "2026-12-25T14:30:00.000Z";
    expect(formatDateTime(iso).length).toBeGreaterThan(5);
    expect(monthShort(iso).length).toBeGreaterThan(0);
    expect(dayNumber(iso)).toMatch(/^\d{1,2}$/);
    expect(timeOnly(iso).length).toBeGreaterThan(0);
  });

  it("round-trips an ISO timestamp through datetime-local format to the same instant", () => {
    const original = new Date(2026, 11, 25, 19, 45, 0, 0);
    const localValue = toLocalInput(original.toISOString());

    expect(localValue).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(new Date(localValue).getTime()).toBe(original.getTime());
  });
});

describe("categories", () => {
  it("exposes all four categories with readable labels and color classes", () => {
    expect(CATEGORIES).toEqual(["concert", "conference", "sports", "theatre"]);
    for (const cat of CATEGORIES) {
      expect(categoryLabel(cat).length).toBeGreaterThan(0);
      expect(categoryColors[cat]).toBeDefined();
    }
  });
});
