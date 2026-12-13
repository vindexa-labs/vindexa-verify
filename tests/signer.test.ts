import { afterEach, describe, expect, it, vi } from "vitest";
import { getAddress } from "viem";
import { fetchSigner, VINDEXA_SIGNER } from "../src/index.js";

describe("VINDEXA_SIGNER", () => {
  it("is a checksummed address", () => {
    expect(getAddress(VINDEXA_SIGNER)).toBe(VINDEXA_SIGNER);
  });
});

describe("fetchSigner", () => {
  afterEach(() => vi.unstubAllGlobals());
  const reply = (status: number, body: unknown) => vi.stubGlobal("fetch", vi.fn(async (url: URL) => {
    expect(String(url)).toBe("https://dapp.vindexa.app/api/signer");
    return new Response(JSON.stringify(body), { status });
  }));

  it("returns the checksummed signer", async () => {
    reply(200, { signer: VINDEXA_SIGNER.toLowerCase() });
    expect(await fetchSigner()).toBe(VINDEXA_SIGNER);
  });

  it("throws on an HTTP error", async () => {
    reply(500, { error: "x" });
    await expect(fetchSigner()).rejects.toThrow("HTTP 500");
  });

  it("throws on a reply with no address", async () => {
    reply(200, { signer: "nope" });
    await expect(fetchSigner()).rejects.toThrow("no valid address");
  });
});
