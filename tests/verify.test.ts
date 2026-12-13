import { describe, expect, it } from "vitest";
import { PROBLEM, verifyCheck, VINDEXA_SIGNER } from "../src/index.js";
import { fixture } from "./helpers.js";

describe("verifyCheck", () => {
  it("accepts both live checks", async () => {
    for (const name of ["pay", "stop"] as const) {
      const r = await verifyCheck(fixture(name));
      expect(r.problems).toEqual([]);
      expect(r.valid).toBe(true);
      expect(r.recovered).toBe(VINDEXA_SIGNER);
      expect(r.verdict).toBe(name);
    }
  });
});
