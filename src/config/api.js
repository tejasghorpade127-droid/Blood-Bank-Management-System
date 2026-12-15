const configuredBase = (import.meta.env?.VITE_API_BASE_URL || "/api").trim();

export const API_BASE_URL = configuredBase.replace(/\/+$/, "");
export const API_TIMEOUT_MS = 12_000;

export const API_ENDPOINTS = {
  auth: {
    google: "/auth/google/",
    session: "/auth/me/",
    login: "/auth/login/",
    logout: "/auth/logout/",
    register: "/auth/register/",
    refresh: "/auth/token/refresh/",
    verify: "/auth/token/verify/",
  },
  health: "/health/",
  healthDatabase: "/health/database/",
  dashboard: "/dashboard/",
  records: (page) => `/records/${encodeURIComponent(page)}/`,
  recordItem: (page, id) => `/records/${encodeURIComponent(page)}/${encodeURIComponent(id)}/`,
  pendingStaff: "/staff/pending/",
  staffStatus: (id) => `/staff/${encodeURIComponent(id)}/status/`,
};

export function getApiUrl(endpoint) {
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${path}`;
}
