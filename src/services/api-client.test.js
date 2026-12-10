import assert from "node:assert/strict";
import test from "node:test";
import { apiRequest } from "./api-client.js";

function withFetch(mock, callback) {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = mock;
  return Promise.resolve()
    .then(callback)
    .finally(() => { globalThis.fetch = previousFetch; });
}

test("API client centralizes URL, JSON headers, credentials, and body handling", async () => {
  await withFetch(async (url, options) => {
    assert.equal(url, "/api/auth/login");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.headers.get("Content-Type"), "application/json");
    assert.deepEqual(JSON.parse(options.body), { username: "staff" });
    return { ok: true, status: 200, text: async () => "{\"user\":{\"username\":\"staff\"}}" };
  }, async () => {
    assert.deepEqual(await apiRequest("/auth/login", { method: "POST", body: { username: "staff" } }), {
      user: { username: "staff" },
    });
  });
});

test("API client preserves structured HTTP errors and status codes", async () => {
  await withFetch(async () => ({
    ok: false,
    status: 401,
    text: async () => "{\"error\":\"Please sign in.\"}",
  }), async () => {
    await assert.rejects(apiRequest("/auth/me"), (error) => {
      assert.equal(error.message, "Please sign in.");
      assert.equal(error.status, 401);
      return true;
    });
  });
});

test("API client reports non-JSON responses and network failures clearly", async () => {
  await withFetch(async () => ({ ok: false, status: 500, text: async () => "<html>error</html>" }), async () => {
    await assert.rejects(apiRequest("/health"), /unexpected response \(HTTP 500\)/);
  });
  await withFetch(async () => { throw new TypeError("offline"); }, async () => {
    await assert.rejects(apiRequest("/health"), /Cannot reach the API/);
  });
});

test("API client leaves multipart content type to the browser and times out", async () => {
  const form = new FormData();
  form.set("name", "A donor");
  await withFetch(async (_url, options) => {
    assert.equal(options.body, form);
    assert.equal(options.headers.has("Content-Type"), false);
    return { ok: true, status: 200, text: async () => "{}" };
  }, async () => {
    await apiRequest("/records/donors", { method: "POST", body: form });
  });

  await withFetch((_url, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener("abort", () => {
      const error = new Error("aborted");
      error.name = "AbortError";
      reject(error);
    }, { once: true });
  }), async () => {
    await assert.rejects(apiRequest("/slow", { timeoutMs: 5 }), /too long to respond/);
  });
});
