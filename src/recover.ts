import { recoverMessageAddress, type Hex } from "viem";
import { signedMessage, type Check } from "./message.js";

// The address that signed this check with EIP-191 (personal_sign), or null when the signature cannot be read.
export async function recoverSigner(check: Check): Promise<`0x${string}` | null> {
  const { signature } = check;
  if (typeof signature !== "string" || !/^0x[0-9a-fA-F]{130}$/.test(signature)) return null;
  try {
    return await recoverMessageAddress({ message: signedMessage(check), signature: signature as Hex });
  } catch {
    return null;
  }
}
