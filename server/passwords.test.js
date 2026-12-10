import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "./passwords.js";

test("password hashes verify without storing the original password", async () => {
  const password = "correct horse battery staple";
  const passwordHash = await hashPassword(password);

  assert.notEqual(passwordHash, password);
  assert.match(passwordHash, /^scrypt\$/);
  assert.equal(await verifyPassword(password, passwordHash), true);
  assert.equal(await verifyPassword("not the password", passwordHash), false);
});

test("password verification rejects malformed stored hashes", async () => {
  assert.equal(await verifyPassword("password", "not-a-password-hash"), false);
});
