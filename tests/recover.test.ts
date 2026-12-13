import { describe, expect, it } from "vitest";
import { recoverSigner } from "../src/recover.js";
import { VINDEXA_SIGNER } from "../src/signer.js";
import { fixture } from "./helpers.js";

describe("recoverSigner", () => {
  it("recovers the Vindexa signer from both live checks", async () => {
    expect(await recoverSigner(fixture("pay"))).toBe(VINDEXA_SIGNER);
    expect(await recoverSigner(fixture("stop"))).toBe(VINDEXA_SIGNER);
  });

  it("returns null without a 65-byte hex signature", async () => {
    expect(await recoverSigner({ ...fixture("pay"), signature: "0x1234" })).toBeNull();
    expect(await recoverSigner({ ...fixture("pay"), signature: 7 })).toBeNull();
  });
});
