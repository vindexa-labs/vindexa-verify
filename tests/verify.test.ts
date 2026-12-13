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

describe("signer option", () => {
  it("accepts the Vindexa signer in lower case", async () => {
    const r = await verifyCheck(fixture("pay"), { signer: VINDEXA_SIGNER.toLowerCase() as `0x${string}` });
    expect(r.valid).toBe(true);
    expect(r.signer).toBe(VINDEXA_SIGNER);
  });

  it("throws for a signer that is not an address", async () => {
    await expect(verifyCheck(fixture("pay"), { signer: "0x12" })).rejects.toThrow("Give the signer as an address");
  });

  it("fails a check whose signer field is in lower case, like the server", async () => {
    const r = await verifyCheck({ ...fixture("pay"), signer: VINDEXA_SIGNER.toLowerCase() });
    expect(r.problems).toEqual([PROBLEM.signature, PROBLEM.signer]);
  });
});
