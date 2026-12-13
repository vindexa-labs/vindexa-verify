import { describe, expect, it } from "vitest";
import { PROBLEM, verifyCheck } from "../src/index.js";
import { fixture } from "./helpers.js";

const check = fixture("pay");
const at = Date.parse(check.checkedAt as string);

describe("age", () => {
  it("measures the age from checkedAt to now", async () => {
    expect((await verifyCheck(check, { now: at + 1234 })).ageMs).toBe(1234);
  });

  it("has no age limit by default", async () => {
    expect((await verifyCheck(check, { now: at + 365 * 24 * 3600_000 })).valid).toBe(true);
  });

  it("accepts a check at the limit and fails one after it", async () => {
    expect((await verifyCheck(check, { now: at + 60_000, maxAgeMs: 60_000 })).valid).toBe(true);
    const r = await verifyCheck(check, { now: at + 60_001, maxAgeMs: 60_000 });
    expect(r.valid).toBe(false);
    expect(r.problems).toEqual([PROBLEM.tooOld(60_000)]);
    expect(r.problems[0]).toBe("The check is older than 60 seconds.");
  });

  it("fails a checkedAt that is not a date", async () => {
    const r = await verifyCheck({ ...check, checkedAt: "yesterday" }, { now: at });
    expect(r.ageMs).toBeNull();
    expect(r.problems).toContain(PROBLEM.badTime);
  });
});

describe("future", () => {
  it("fails a check made after now", async () => {
    const r = await verifyCheck(check, { now: at - 1 });
    expect(r.ageMs).toBe(-1);
    expect(r.problems).toEqual([PROBLEM.future]);
  });

  it("accepts a check made at now", async () => {
    expect((await verifyCheck(check, { now: at, maxAgeMs: 0 })).valid).toBe(true);
  });
});

describe("age words", () => {
  it("says second for 1 and seconds for other values", () => {
    expect(PROBLEM.tooOld(1000)).toBe("The check is older than 1 second.");
    expect(PROBLEM.tooOld(600_000)).toBe("The check is older than 600 seconds.");
    expect(PROBLEM.tooOld(500)).toBe("The check is older than 0.5 seconds.");
  });
});
