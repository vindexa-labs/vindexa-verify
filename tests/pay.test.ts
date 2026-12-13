import { describe, expect, it } from "vitest";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { canPay, PAY_PROBLEM, PAY_WINDOW_MS } from "../src/index.js";
import { fixture } from "./helpers.js";

const pay = fixture("pay");
const at = Date.parse(pay.checkedAt as string);

describe("canPay", () => {
  it("allows the live pay check with its amount and seller", async () => {
    const r = await canPay(pay, { now: at + 1000 });
    expect(r).toEqual({ ok: true, amount: "5", seller: "0x8366a39CC670B4001A1121B8F6A443A643e40951", problems: [] });
  });

  it("refuses the live stop check", async () => {
    const stop = fixture("stop");
    const r = await canPay(stop, { now: Date.parse(stop.checkedAt as string) + 1000 });
    expect(r.ok).toBe(false);
    expect(r.amount).toBeNull();
    expect(r.seller).toBeNull();
    expect(r.problems).toEqual([PAY_PROBLEM.verdict("stop")]);
  });

  it("refuses a pay check that was changed", async () => {
    const r = await canPay({ ...pay, amount: "5000" }, { now: at + 1000 });
    expect(r.ok).toBe(false);
    expect(r.problems).toEqual([PAY_PROBLEM.unsigned]);
  });
});

describe("canPay window", () => {
  it("allows a check 1 ms under 10 minutes old", async () => {
    expect((await canPay(pay, { now: at + PAY_WINDOW_MS - 1 })).ok).toBe(true);
  });

  it("refuses a check exactly 10 minutes old, like preparePayment", async () => {
    const r = await canPay(pay, { now: at + PAY_WINDOW_MS });
    expect(r.ok).toBe(false);
    expect(r.problems).toEqual([PAY_PROBLEM.tooOld]);
  });

  it("refuses a check 1 ms over 10 minutes old", async () => {
    expect((await canPay(pay, { now: at + PAY_WINDOW_MS + 1 })).problems).toEqual([PAY_PROBLEM.tooOld]);
  });

  it("allows a check made a little after now, like preparePayment", async () => {
    expect((await canPay(pay, { now: at - 500 })).ok).toBe(true);
  });

  it("is 10 minutes", () => {
    expect(PAY_WINDOW_MS).toBe(600_000);
  });
});

describe("canPay amount", () => {
  it("refuses a signed pay check with no amount", async () => {
    const { signature: _s, signer: _w, ...body } = pay;
    const key = privateKeyToAccount(generatePrivateKey());
    const noAmount = { ...body, amount: null };
    const check = { ...noAmount, signature: await key.signMessage({ message: JSON.stringify(noAmount) }), signer: key.address };
    const r = await canPay(check, { signer: key.address, now: at });
    expect(r.problems).toEqual([PAY_PROBLEM.noAmount]);
  });
});
