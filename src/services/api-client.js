import { API_BASE_URL, API_TIMEOUT_MS, getApiUrl } from "../config/api.js";

export async function apiRequest(endpoint, options = {}) {
  const { timeoutMs = API_TIMEOUT_MS, headers: providedHeaders, ...requestOptions } = options;
  const headers = new Headers(providedHeaders);
  const isFormData = typeof FormData !== "undefined" && requestOptions.body instanceof FormData;
  let body = requestOptions.body;

  if (body !== undefined && body !== null && typeof body !== "string" && !isFormData) {
    body = JSON.stringify(body);
  }
  if (body !== undefined && body !== null && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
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
      const error = new Error(result?.error || `The request failed (HTTP ${response.status}).`);
      error.status = response.status;
      if (response.status === 401 && typeof window !== "undefined") {
        window.dispatchEvent(new Event("lifeline:unauthorized"));
      }
      throw error;
    }
    return result;
  } finally {
    clearTimeout(timeoutId);
  }
}
