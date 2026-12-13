import { describe, expect, it } from "vitest";
import { PROBLEM, verifyCheck } from "../src/index.js";
import { fixture } from "./helpers.js";

describe("a changed check fails", () => {
  it("fails when the verdict changes", async () => {
    const r = await verifyCheck({ ...fixture("stop"), verdict: "pay" });
    expect(r.valid).toBe(false);
    expect(r.problems).toEqual([PROBLEM.signature]);
  });

  it("fails when the amount changes", async () => {
    const r = await verifyCheck({ ...fixture("pay"), amount: "50" });
    expect(r.valid).toBe(false);
    expect(r.problems).toEqual([PROBLEM.signature]);
  });

  it("fails when the seller address changes", async () => {
    const check = fixture("pay");
    const seller = { ...(check.seller as object), address: "0x0000000000000000000000000000000000000001" };
    expect((await verifyCheck({ ...check, seller })).problems).toEqual([PROBLEM.signature]);
  });

  it("fails when a key moves", async () => {
    const { verdict, ...rest } = fixture("pay");
    const r = await verifyCheck({ ...rest, verdict });
    expect(r.valid).toBe(false);
    expect(r.problems).toEqual([PROBLEM.signature]);
  });
});
