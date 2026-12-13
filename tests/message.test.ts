import { describe, expect, it } from "vitest";
import { signedMessage } from "../src/message.js";
import { fixture } from "./helpers.js";

describe("signedMessage", () => {
  it("leaves out signature and signer", () => {
    const msg = signedMessage(fixture("pay"));
    expect(msg).not.toContain('"signature"');
    expect(msg).not.toContain('"signer"');
    expect(msg.startsWith('{"verdict":"pay","reasons":')).toBe(true);
    expect(msg.endsWith(`"checkedAt":"${fixture("pay").checkedAt}"}`)).toBe(true);
  });

  it("keeps the key order of the parsed object", () => {
    const { verdict, ...rest } = fixture("pay");
    expect(signedMessage({ ...rest, verdict })).not.toBe(signedMessage(fixture("pay")));
  });
});
