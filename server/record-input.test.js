import assert from "node:assert/strict";
import test from "node:test";
import { describeRecordFields, normalizeRecordInput } from "./record-input.js";

const schema = [
  { Field: "donor_id", Type: "int", Null: "NO", Key: "PRI", Default: null, Extra: "" },
  { Field: "name", Type: "varchar(100)", Null: "NO", Key: "", Default: null, Extra: "" },
  { Field: "blood_group", Type: "enum('A+','B+','O\\'-')", Null: "NO", Key: "", Default: null, Extra: "" },
  { Field: "email", Type: "varchar(100)", Null: "YES", Key: "", Default: null, Extra: "" },
  { Field: "created_at", Type: "timestamp", Null: "NO", Key: "", Default: "CURRENT_TIMESTAMP", Extra: "" },
  { Field: "generated_id", Type: "int", Null: "NO", Key: "PRI", Default: null, Extra: "auto_increment" },
];

test("record form fields omit generated columns and expose required types", () => {
  assert.deepEqual(describeRecordFields(schema), [
    { key: "donor_id", label: "Donor Id", type: "number", required: true, options: [] },
    { key: "name", label: "Name", type: "text", required: true, options: [] },
    { key: "blood_group", label: "Blood Group", type: "select", required: true, options: ["A+", "B+", "O'-"] },
    { key: "email", label: "Email", type: "email", required: false, options: [] },
    { key: "created_at", label: "Created At", type: "datetime-local", required: false, options: [] },
  ]);
});

test("record input validates required, enum, and numeric values and preserves defaults", () => {
  assert.deepEqual(
    normalizeRecordInput(
      { donor_id: "8", name: "  Ana  ", blood_group: "A+", email: "", created_at: "" },
      schema,
    ),
    { names: ["donor_id", "name", "blood_group", "email"], values: [8, "Ana", "A+", null] },
  );
  assert.throws(() => normalizeRecordInput({ name: "Ana" }, schema), /Donor Id is required/);
  assert.throws(
    () => normalizeRecordInput({ donor_id: "8", name: "Ana", blood_group: "X" }, schema),
    /Choose a valid blood group/,
  );
  assert.throws(
    () => normalizeRecordInput({ donor_id: "8.5", name: "Ana", blood_group: "A+" }, schema),
    /must be a valid number/,
  );
  assert.throws(
    () => normalizeRecordInput({ donor_id: "8", name: "Ana", blood_group: "A+", table: "other" }, schema),
    /cannot be added/,
  );
});
