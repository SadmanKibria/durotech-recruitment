import assert from "node:assert/strict";
import test from "node:test";
import { date, money } from "../app/portal/portal-format.ts";

test("formats stored pence as whole pounds in portal summaries", () => {
  assert.equal(money(123450), "£1,235");
  assert.equal(money(-5000), "-£50");
  assert.equal(money(0), "£0");
});

test("renders legacy database timestamps and ISO timestamps consistently", () => {
  assert.equal(date("2026-10-18 12:00:00"), date("2026-10-18T12:00:00Z"));
  assert.match(date("2026-10-18T12:00:00Z"), /Oct 2026$/);
});
