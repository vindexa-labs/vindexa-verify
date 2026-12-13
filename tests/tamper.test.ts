import { describe, expect, it } from "vitest";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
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

describe("a wrong signer fails", () => {
  it("fails a check that another key signed", async () => {
    const { signature: _s, signer: _w, ...body } = fixture("pay");
    const key = privateKeyToAccount(generatePrivateKey());
    const check = { ...body, signature: await key.signMessage({ message: JSON.stringify(body) }), signer: key.address };
    const r = await verifyCheck(check);
    expect(r.recovered).toBe(key.address);
    expect(r.problems).toEqual([PROBLEM.signer]);
  });

  it("accepts that key when you pass it as the signer", async () => {
    const { signature: _s, signer: _w, ...body } = fixture("pay");
    const key = privateKeyToAccount(generatePrivateKey());
    const check = { ...body, signature: await key.signMessage({ message: JSON.stringify(body) }), signer: key.address };
    expect((await verifyCheck(check, { signer: key.address })).valid).toBe(true);
    expect((await verifyCheck(fixture("pay"), { signer: key.address })).problems).toEqual([PROBLEM.signer]);
  });

  it("fails when the signer field names another address", async () => {
    const r = await verifyCheck({ ...fixture("pay"), signer: "0x0000000000000000000000000000000000000001" });
    expect(r.problems).toEqual([PROBLEM.signature, PROBLEM.signer]);
  });
});

describe("a broken signature fails", () => {
  it("fails when one byte of the signature changes", async () => {
    const check = fixture("pay");
    const sig = check.signature as string;
    const r = await verifyCheck({ ...check, signature: sig.slice(0, 10) + (sig[10] === "0" ? "1" : "0") + sig.slice(11) });
    expect(r.valid).toBe(false);
    expect(r.problems).toContain(PROBLEM.signature);
  });

  it("fails when the signature is cut short or not hex", async () => {
    const check = fixture("pay");
    expect((await verifyCheck({ ...check, signature: (check.signature as string).slice(0, 100) })).recovered).toBeNull();
    expect((await verifyCheck({ ...check, signature: "0x" + "zz".repeat(65) })).problems).toEqual([PROBLEM.signature]);
  });
});
