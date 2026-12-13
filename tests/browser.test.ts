import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as browser from "../src/browser.js";
import { fixture } from "./helpers.js";

describe("browser entry", () => {
  it("exports what page/index.html uses", () => {
    expect(Object.keys(browser).sort()).toEqual(["PAY_WINDOW_MS", "VINDEXA_SIGNER", "canPay", "signedMessage", "verifyCheck"]);
  });

  it("verifies a live check", async () => {
    const r = await browser.verifyCheck(fixture("stop"));
    expect(r.valid).toBe(true);
  });
});

describe("page/index.html", () => {
  const html = readFileSync(new URL("../page/index.html", import.meta.url), "utf8");

  it("loads the browser bundle from dist", () => {
    expect(html).toContain('<script src="../dist/verify.browser.js"></script>');
  });

  it("uses only the functions the bundle exports", () => {
    const used = [...html.matchAll(/V\.(\w+)/g)].map((m) => m[1]);
    expect(new Set(used)).toEqual(new Set(["VINDEXA_SIGNER", "verifyCheck", "canPay"]));
  });

  it("never writes check data as HTML", () => {
    expect(html).not.toContain("innerHTML");
  });
});
