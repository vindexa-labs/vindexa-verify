import { describe, expect, it } from "vitest";
import { getAddress } from "viem";
import { VINDEXA_SIGNER } from "../src/index.js";

describe("VINDEXA_SIGNER", () => {
  it("is a checksummed address", () => {
    expect(getAddress(VINDEXA_SIGNER)).toBe(VINDEXA_SIGNER);
  });
});
