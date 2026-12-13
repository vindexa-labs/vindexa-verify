import { describe, expect, it } from "vitest";
import { EXIT, run } from "../src/run.js";
import { fixture } from "./helpers.js";

const pay = fixture("pay");
const at = Date.parse(pay.checkedAt as string);

async function code(args: string[], stdin = JSON.stringify(pay), now = at + 1000) {
  const err: string[] = [];
  const c = await run(args, { out: () => {}, err: (l) => err.push(l), stdin: async () => stdin, now });
  return { c, err: err.join("\n") };
}

describe("exit codes", () => {
  it("0 for a valid check", async () => {
    expect((await code(["-"])).c).toBe(0);
    expect((await code(["-", "--max-age", "60"])).c).toBe(0);
  });

  it("0 for --help", async () => {
    expect((await code(["--help"])).c).toBe(0);
  });

  it("1 for a valid check that is too old or in the future", async () => {
    expect((await code(["-", "--max-age", "0.5"])).c).toBe(EXIT.rule);
    expect((await code(["-"], JSON.stringify(pay), at - 1000)).c).toBe(EXIT.rule);
  });

  it("2 for a changed check", async () => {
    expect((await code(["-"], JSON.stringify({ ...pay, verdict: "review" }))).c).toBe(EXIT.signature);
  });

  it("2 for a broken signature", async () => {
    expect((await code(["-"], JSON.stringify({ ...pay, signature: "0x00" }))).c).toBe(EXIT.signature);
  });

  it("2 when you trust another signer", async () => {
    expect((await code(["-", "--signer", "0x0000000000000000000000000000000000000001"])).c).toBe(EXIT.signature);
  });

  it("3 for JSON that is not an object", async () => {
    expect(await code(["-"], "[]")).toEqual({ c: EXIT.input, err: "The check must be a JSON object." });
    expect((await code(["-"], "null")).c).toBe(EXIT.input);
  });

  it("3 for a check with missing fields", async () => {
    const { checkedAt: _c, ...rest } = pay;
    expect((await code(["-"], JSON.stringify(rest))).c).toBe(EXIT.input);
  });

  it("3 for bad arguments", async () => {
    expect((await code([])).c).toBe(EXIT.input);
    expect((await code(["a.json", "b.json"])).c).toBe(EXIT.input);
    expect((await code(["-", "--max-age", "soon"])).err).toBe("Give --max-age as a number of seconds.");
    expect((await code(["-", "--signer", "vindexa"])).err).toBe("Give --signer as an address (0x and 40 hex characters).");
    expect((await code(["-", "--color"])).c).toBe(EXIT.input);
  });
});
