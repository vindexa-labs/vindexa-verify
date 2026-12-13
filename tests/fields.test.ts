import { describe, expect, it } from "vitest";
import { missingFields, PROBLEM, verifyCheck } from "../src/index.js";
import { fixture } from "./helpers.js";

describe("missing fields", () => {
  it("finds none in the live checks", () => {
    expect(missingFields(fixture("pay"))).toEqual([]);
    expect(missingFields(fixture("stop"))).toEqual([]);
  });

  it("accepts a null amount", () => {
    expect(missingFields({ ...fixture("pay"), amount: null })).toEqual([]);
  });

  it("names each missing field", async () => {
    const { verdict: _v, checkedAt: _c, ...rest } = fixture("pay");
    expect(missingFields(rest)).toEqual(["verdict", "checkedAt"]);
    const r = await verifyCheck(rest);
    expect(r.valid).toBe(false);
    expect(r.verdict).toBeNull();
    expect(r.problems[0]).toBe(PROBLEM.missing(["verdict", "checkedAt"]));
  });

  it("needs a seller address", () => {
    expect(missingFields({ ...fixture("pay"), seller: {} })).toEqual(["seller.address"]);
    expect(missingFields({ ...fixture("pay"), seller: null })).toEqual(["seller.address"]);
  });

  it("names every field of an empty object", () => {
    expect(missingFields({})).toEqual(["verdict", "reasons", "seller", "amount", "checkedAt", "signature", "signer"]);
  });
});
