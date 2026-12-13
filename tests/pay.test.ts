import { describe, expect, it } from "vitest";
import { canPay, PAY_PROBLEM } from "../src/index.js";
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
