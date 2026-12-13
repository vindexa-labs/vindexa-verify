import { missingFields } from "./fields.js";
import { type Check } from "./message.js";
import { recoverSigner } from "./recover.js";
import { VINDEXA_SIGNER } from "./signer.js";

export type VerifyOptions = {
  /** The address you trust. Default: VINDEXA_SIGNER. */
  signer?: `0x${string}`;
};

export type VerifyResult = {
  /** True when the check has no problems. */
  valid: boolean;
  /** The address you trust. */
  signer: `0x${string}`;
  /** The address that signed the check, or null. */
  recovered: `0x${string}` | null;
  verdict: string | null;
  problems: string[];
};

export const PROBLEM = {
  signature: "The signature does not match the check.",
  signer: "The signer is not the Vindexa signer.",
  missing: (fields: string[]) => `The check does not have these fields: ${fields.join(", ")}.`,
} as const;

export async function verifyCheck(check: Check, opts: VerifyOptions = {}): Promise<VerifyResult> {
  const signer = opts.signer ?? VINDEXA_SIGNER;
  const problems: string[] = [];
  const missing = missingFields(check);
  if (missing.length) problems.push(PROBLEM.missing(missing));
  const recovered = await recoverSigner(check);
  if (recovered === null || recovered !== check.signer) problems.push(PROBLEM.signature);
  if (check.signer !== signer) problems.push(PROBLEM.signer);
  return {
    valid: problems.length === 0,
    signer,
    recovered,
    verdict: typeof check.verdict === "string" ? check.verdict : null,
    problems,
  };
}
