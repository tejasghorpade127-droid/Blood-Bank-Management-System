import { API_BASE_URL, API_ENDPOINTS, API_TIMEOUT_MS, getApiUrl } from "../config/api.js";

let accessToken = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

function getCookie(name) {
  if (typeof document === "undefined") return null;
  const entry = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

function isAuthBypassEndpoint(endpoint) {
  return (
    endpoint === API_ENDPOINTS.auth.login ||
    endpoint === API_ENDPOINTS.auth.google ||
    endpoint === API_ENDPOINTS.auth.register ||
    endpoint === API_ENDPOINTS.auth.refresh
  );
}

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const csrfToken = getCookie("csrftoken");
      const headers = new Headers({ "Content-Type": "application/json" });
      if (csrfToken) headers.set("X-CSRFToken", csrfToken);

      const response = await fetch(getApiUrl(API_ENDPOINTS.auth.refresh), {
        method: "POST",
        headers,
        credentials: API_BASE_URL.startsWith("http") ? "include" : "same-origin",
      });
      if (!response.ok) {
        setAccessToken(null);
        return null;
      }
      const data = await response.json();
      setAccessToken(data?.access || null);
      return accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function apiRequest(endpoint, options = {}) {
  const { timeoutMs = API_TIMEOUT_MS, headers: providedHeaders, _retried = false, ...requestOptions } = options;
  const headers = new Headers(providedHeaders);
  const isFormData = typeof FormData !== "undefined" && requestOptions.body instanceof FormData;
  let body = requestOptions.body;

  if (body !== undefined && body !== null && typeof body !== "string" && !isFormData) {
    body = JSON.stringify(body);
  }
  if (body !== undefined && body !== null && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  const csrfToken = getCookie("csrftoken");
  if (csrfToken && !headers.has("X-CSRFToken")) {
    headers.set("X-CSRFToken", csrfToken);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response;
    try {
      response = await fetch(getApiUrl(endpoint), {
        ...requestOptions,
        body,
        headers,
        credentials: API_BASE_URL.startsWith("http") ? "include" : "same-origin",
        signal: controller.signal,
      });
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error("The server took too long to respond. Please try again.");
      }
      throw new Error("Cannot reach the API. Check the backend URL, deployment logs, and network settings.");
    }

    if (response.status === 401 && !_retried && !isAuthBypassEndpoint(endpoint)) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return apiRequest(endpoint, { ...options, _retried: true });
      }
    }

    const responseText = await response.text();
    let result = null;
    if (responseText) {
      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(`The API returned an unexpected response (HTTP ${response.status}). Check that the API is deployed and configured.`);
      }
    }

    if (!response.ok) {
      const error = new Error(result?.error || result?.detail || `The request failed (HTTP ${response.status}).`);
      error.status = response.status;
      if (response.status === 401 && typeof window !== "undefined") {
        setAccessToken(null);
        window.dispatchEvent(new Event("lifeline:unauthorized"));
      }
      throw error;
    }
    return result;
  } finally {
    clearTimeout(timeoutId);
  }
}
