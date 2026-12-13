import { getAddress, isAddress } from "viem";

// The address that signs every check on dapp.vindexa.app. Confirm it with fetchSigner().
export const VINDEXA_SIGNER = "0x3E8af3212f0F9ae728ea1F8AC35919B4EC75D40D" as const;

export const VINDEXA_APP = "https://dapp.vindexa.app";

// Reads the live signer from GET /api/signer. Use it to confirm VINDEXA_SIGNER.
export async function fetchSigner(app: string = VINDEXA_APP): Promise<`0x${string}`> {
  const res = await fetch(new URL("/api/signer", app), { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`The signer request failed with HTTP ${res.status}.`);
  const body = (await res.json().catch(() => null)) as { signer?: unknown } | null;
  if (typeof body?.signer !== "string" || !isAddress(body.signer)) throw new Error("The signer reply has no valid address.");
  return getAddress(body.signer);
}
