import type { Check } from "./message.js";

// The fields that runCheck on dapp.vindexa.app puts in every check. `amount` can be null, but the key is always there.
export const FIELDS = ["verdict", "reasons", "seller", "amount", "checkedAt", "signature", "signer"] as const;

export function missingFields(check: Check): string[] {
  const missing: string[] = FIELDS.filter((f) => !(f in check));
  const seller = check.seller as { address?: unknown } | null | undefined;
  if ("seller" in check && typeof seller?.address !== "string") missing.push("seller.address");
  return missing;
}
