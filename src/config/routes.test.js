import assert from "node:assert/strict";
import test from "node:test";
import { getAppPath, parseAppPath } from "./routes.js";

const managementPages = new Set(["donors", "blood_stock", "appointment"]);

test("app route parser resolves landing, login, dashboard, and management deep links", () => {
  assert.deepEqual(parseAppPath("/", managementPages), { screen: "landing", page: "dashboard", notFound: false });
  assert.deepEqual(parseAppPath("/login", managementPages), { screen: "login", page: "dashboard", notFound: false });
  assert.deepEqual(parseAppPath("/dashboard", managementPages), { screen: "dashboard", page: "dashboard", notFound: false });
  assert.deepEqual(parseAppPath("/manage/blood_stock", managementPages), { screen: "dashboard", page: "blood_stock", notFound: false });
  assert.deepEqual(parseAppPath("/manage/donors/", managementPages), { screen: "dashboard", page: "donors", notFound: false });
});

test("unknown paths and unknown management sections resolve to the not-found screen", () => {
  assert.equal(parseAppPath("/missing", managementPages).notFound, true);
  assert.equal(parseAppPath("/manage/secret", managementPages).notFound, true);
  assert.equal(parseAppPath("/manage/a%2fb", managementPages).notFound, true);
});

test("app state maps back to stable browser paths", () => {
  assert.equal(getAppPath("landing", "dashboard"), "/");
  assert.equal(getAppPath("login", "dashboard"), "/login");
  assert.equal(getAppPath("dashboard", "dashboard"), "/dashboard");
  assert.equal(getAppPath("dashboard", "donors"), "/manage/donors");
});
