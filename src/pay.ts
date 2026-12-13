import type { Check } from "./message.js";
import { verifyCheck, type VerifyOptions } from "./verify.js";

// Same window as preparePayment on dapp.vindexa.app.
export const PAY_WINDOW_MS = 10 * 60 * 1000;

export type PayResult = {
  /** True when this check allows a payment now. */
  ok: boolean;
  /** The USDG amount the check allows, as a decimal string. */
  amount: string | null;
  /** The seller address the check allows. */
  seller: `0x${string}` | null;
  problems: string[];
};

export const PAY_PROBLEM = {
  unsigned: "Vindexa did not sign this check.",
  verdict: (v: string | null) => `The verdict is ${v}. Only a pay verdict gets a payment.`,
  noAmount: "The check has no amount. Run the check with an amount first.",
  tooOld: "The check is older than 10 minutes. Run it again.",
} as const;

// Follows preparePayment: a Vindexa signature, verdict "pay", an amount, and a check made less than 10 minutes ago.
export async function canPay(check: Check, opts: Pick<VerifyOptions, "signer" | "now"> = {}): Promise<PayResult> {
  const v = await verifyCheck(check, { signer: opts.signer, now: opts.now });
  const problems: string[] = [];
  if (v.recovered === null || v.recovered !== v.signer || check.signer !== v.signer) problems.push(PAY_PROBLEM.unsigned);
  if (v.verdict !== "pay") problems.push(PAY_PROBLEM.verdict(v.verdict));
  const amount = typeof check.amount === "string" && check.amount ? check.amount : null;
  if (!amount) problems.push(PAY_PROBLEM.noAmount);
  if (!(v.ageMs !== null && v.ageMs < PAY_WINDOW_MS)) problems.push(PAY_PROBLEM.tooOld);
  const seller = (check.seller as { address?: unknown } | null)?.address;
  const ok = problems.length === 0;
  return { ok, amount: ok ? amount : null, seller: ok && typeof seller === "string" ? (seller as `0x${string}`) : null, problems };
}
