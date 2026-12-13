import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { EXIT, run } from "../src/run.js";
import { fixture } from "./helpers.js";

const file = (name: string) => fileURLToPath(new URL(`./fixtures/${name}.json`, import.meta.url));
const at = Date.parse(fixture("pay").checkedAt as string);

async function cli(args: string[], now = at + 5000) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await run(args, { out: (l) => out.push(l), err: (l) => err.push(l), now });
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
});
