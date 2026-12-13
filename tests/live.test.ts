import { describe, expect, it } from "vitest";
import { canPay, fetchSigner, verifyCheck, VINDEXA_APP, VINDEXA_SIGNER, type Check } from "../src/index.js";

// Makes one real check on dapp.vindexa.app. The API is rate limited, so this file makes only one.
describe("live", () => {
  it("reads the same signer from /api/signer", async () => {
    expect(await fetchSigner()).toBe(VINDEXA_SIGNER);
  });

  it("verifies a fresh check", async () => {
    const res = await fetch(new URL("/api/check", VINDEXA_APP), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ seller: "0x8366a39cc670b4001a1121b8f6a443a643e40951", amount: "5" }),
    });
    expect(res.status).toBe(200);
    const check = (await res.json()) as Check;
    const v = await verifyCheck(check, { maxAgeMs: 120_000 });
    expect(v.problems).toEqual([]);
    expect(["pay", "review", "stop"]).toContain(v.verdict);

    const p = await canPay(check);
    expect(p.ok).toBe(v.verdict === "pay");
    if (p.ok) expect(p.amount).toBe("5");

    expect((await verifyCheck({ ...check, amount: "6" })).valid).toBe(false);
  }, 60_000);
});
