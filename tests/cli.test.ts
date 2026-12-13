import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { EXIT, run } from "../src/run.js";
import { fixture } from "./helpers.js";

const file = (name: string) => fileURLToPath(new URL(`./fixtures/${name}.json`, import.meta.url));
const at = Date.parse(fixture("pay").checkedAt as string);

async function cli(args: string[], now = at + 5000, stdin?: string) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await run(args, { out: (l) => out.push(l), err: (l) => err.push(l), now, stdin: async () => stdin ?? "" });
  return { code, out: out.join("\n"), err: err.join("\n") };
}

describe("cli", () => {
  it("prints a valid check and exits 0", async () => {
    const r = await cli([file("pay")]);
    expect(r.code).toBe(EXIT.valid);
    expect(r.out).toContain("Verdict:  pay");
    expect(r.out).toContain("Amount:   5 USDG");
    expect(r.out).toContain("(5 s ago)");
  });

  it("exits 1 when the check is older than --max-age", async () => {
    const r = await cli([file("pay"), "--max-age", "1"]);
    expect(r.code).toBe(EXIT.rule);
    expect(r.out).toContain("- The check is older than 1 seconds.");
  });

  it("exits 3 for a file that is not there", async () => {
    expect((await cli(["nope.json"])).code).toBe(EXIT.input);
  });

  it("reads the check from standard input with -", async () => {
    const stop = fixture("stop");
    const r = await cli(["-"], Date.parse(stop.checkedAt as string) + 5000, JSON.stringify(stop));
    expect(r.code).toBe(EXIT.valid);
    expect(r.out).toContain("Verdict:  stop");
  });

  it("exits 3 when standard input is not JSON", async () => {
    const r = await cli(["-"], at, "not json");
    expect(r.code).toBe(EXIT.input);
    expect(r.err).toBe("The check is not valid JSON.");
  });

  it("allows a payment with --pay for a fresh pay check", async () => {
    const r = await cli([file("pay"), "--pay"]);
    expect(r.code).toBe(EXIT.valid);
    expect(r.out).toContain("Pay:      allowed, 5 USDG to 0x8366a39CC670B4001A1121B8F6A443A643e40951");
  });

  it("exits 1 with --pay for a stop check", async () => {
    const stop = fixture("stop");
    const r = await cli([file("stop"), "--pay"], Date.parse(stop.checkedAt as string) + 1000);
    expect(r.code).toBe(EXIT.rule);
    expect(r.out).toContain("- The verdict is stop. Only a pay verdict gets a payment.");
  });

  it("exits 1 with --pay for a pay check older than 10 minutes", async () => {
    const r = await cli([file("pay"), "--pay"], at + 10 * 60 * 1000);
    expect(r.code).toBe(EXIT.rule);
    expect(r.out).toContain("- The check is older than 10 minutes. Run it again.");
  });

  it("prints JSON with --json", async () => {
    const r = await cli([file("pay"), "--json", "--pay"]);
    const json = JSON.parse(r.out);
    expect(r.code).toBe(EXIT.valid);
    expect(json).toMatchObject({ valid: true, verdict: "pay", ageMs: 5000, problems: [], exitCode: 0 });
    expect(json.pay).toEqual({ ok: true, amount: "5", seller: "0x8366a39CC670B4001A1121B8F6A443A643e40951", problems: [] });
  });

  it("prints the problems as JSON for a changed check", async () => {
    const r = await cli(["-", "--json"], at, JSON.stringify({ ...fixture("pay"), amount: "6" }));
    expect(r.code).toBe(EXIT.signature);
    expect(JSON.parse(r.out)).toMatchObject({ valid: false, problems: ["The signature does not match the check."], exitCode: 2 });
  });
});
