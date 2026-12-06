const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      payload.error || `Request failed with status ${res.status}`,
      res.status,
      payload.details || null
    );
  }
  return payload;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      sp.set(k, String(v).trim());
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const healthApi = {
  check: () => request("/api/health"),
};

export const doctorsApi = {
  list: (filters = {}) => request(`/api/doctors${buildQuery(filters)}`),
  getById: (id) => request(`/api/doctors/${id}`),
  create: (body) =>
    request("/api/doctors", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) =>
    request(`/api/doctors/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  remove: (id) => request(`/api/doctors/${id}`, { method: "DELETE" }),
};

export const appointmentsApi = {
  list: (filters = {}) => request(`/api/appointments${buildQuery(filters)}`),
  getById: (id) => request(`/api/appointments/${id}`),
  create: (body) =>
    request("/api/appointments", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) =>
    request(`/api/appointments/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  remove: (id) => request(`/api/appointments/${id}`, { method: "DELETE" }),
};
