const API_BASE = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api`;

let unauthorizedHandler = null;

/**
 * Registers a callback invoked when an authenticated request receives HTTP 401.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

async function request(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("token");
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      "Cannot reach the server. Check your connection and try again."
    );
  }

  if (res.status === 401 && token && unauthorizedHandler) {
    unauthorizedHandler();
  }

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error ?? "Something went wrong");
  }

  return data;
}

export function register(email, password) {
  return request("/auth/register", {
    method: "POST",
    body: { email, password },
  });
}

export function login(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export function listEvents() {
  return request("/events");
}

export function searchEvents(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value));
    }
  }
  const query = params.toString();
  return request(query ? `/events/search?${query}` : "/events/search");
}

export function createEvent(payload) {
  return request("/events", {
    method: "POST",
    body: payload,
  });
}

export function updateEvent(id, payload) {
  return request(`/events/${id}`, {
    method: "PUT",
    body: payload,
  });
}

export function deleteEvent(id) {
  return request(`/events/${id}`, {
    method: "DELETE",
  });
}

export function addSeats(id, seats) {
  return request(`/events/${id}/add-seats`, {
    method: "POST",
    body: { seats },
  });
}

export function bookEvent(id, tickets) {
  return request(`/events/${id}/book`, {
    method: "POST",
    body: { tickets },
  });
}

export function myBookings() {
  return request("/bookings/me");
}

export function cancelBooking(id) {
  return request(`/bookings/${id}/cancel`, {
    method: "POST",
  });
}
