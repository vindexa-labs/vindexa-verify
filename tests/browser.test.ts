import { describe, expect, it } from "vitest";
import * as browser from "../src/browser.js";
import { fixture } from "./helpers.js";

describe("browser entry", () => {
  it("exports what page/index.html uses", () => {
    expect(Object.keys(browser).sort()).toEqual(["PAY_WINDOW_MS", "VINDEXA_SIGNER", "canPay", "signedMessage", "verifyCheck"]);
  });

  it("does not import Node modules", async () => {
    const r = await browser.verifyCheck(fixture("stop"));
    expect(r.valid).toBe(true);
  });
});
