import { getAddress, isAddress } from "viem";
import { missingFields } from "./fields.js";
import { type Check } from "./message.js";
import { recoverSigner } from "./recover.js";
import { VINDEXA_SIGNER } from "./signer.js";

export type VerifyOptions = {
  /** The address you trust, in any letter case. Default: VINDEXA_SIGNER. */
  signer?: `0x${string}`;
  /** A check older than this many milliseconds is not valid. Default: no limit. */
  maxAgeMs?: number;
  /** The time to compare with, in milliseconds since 1970. Default: Date.now(). */
  now?: number;
};

export type VerifyResult = {
  /** True when the check has no problems. */
  valid: boolean;
  /** The address you trust. */
  signer: `0x${string}`;
  /** The address that signed the check, or null. */
  recovered: `0x${string}` | null;
  verdict: string | null;
  /** Milliseconds from checkedAt to now, or null when checkedAt is not a date. */
  ageMs: number | null;
  problems: string[];
};

export const PROBLEM = {
  signature: "The signature does not match the check.",
  signer: "The signer is not the Vindexa signer.",
  badTime: "The check time is not a valid date.",
  tooOld: (maxAgeMs: number) => `The check is older than ${maxAgeMs / 1000} second${maxAgeMs === 1000 ? "" : "s"}.`,
  future: "The check time is in the future.",
  missing: (fields: string[]) => `The check does not have these fields: ${fields.join(", ")}.`,
} as const;

export async function verifyCheck(check: Check, opts: VerifyOptions = {}): Promise<VerifyResult> {
  if (opts.signer !== undefined && !isAddress(opts.signer, { strict: false })) throw new TypeError("Give the signer as an address (0x and 40 hex characters).");
  // The server sends the signer in checksum form, so compare in that form.
  const signer = opts.signer === undefined ? VINDEXA_SIGNER : getAddress(opts.signer);
  const problems: string[] = [];
  const missing = missingFields(check);
  if (missing.length) problems.push(PROBLEM.missing(missing));
  const recovered = await recoverSigner(check);
  if (recovered === null || recovered !== check.signer) problems.push(PROBLEM.signature);
  if (check.signer !== signer) problems.push(PROBLEM.signer);

  const at = typeof check.checkedAt === "string" ? Date.parse(check.checkedAt) : NaN;
  const ageMs = Number.isNaN(at) ? null : (opts.now ?? Date.now()) - at;
  if (ageMs === null) {
    if ("checkedAt" in check) problems.push(PROBLEM.badTime);
  } else if (ageMs < 0) problems.push(PROBLEM.future);
  else if (opts.maxAgeMs !== undefined && ageMs > opts.maxAgeMs) problems.push(PROBLEM.tooOld(opts.maxAgeMs));
  return {
    valid: problems.length === 0,
    signer,
    recovered,
    verdict: typeof check.verdict === "string" ? check.verdict : null,
    ageMs,
    problems,
  };
}
