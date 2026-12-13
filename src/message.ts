// A check as the API sends it: the signed body, then `signature` and `signer`.
export type Check = Record<string, unknown>;

// The server signs JSON.stringify(body), where body is the check without `signature` and `signer`.
// JSON.stringify keeps the key order of the object, so pass the object as you parsed it. Do not re-order keys.
export function signedMessage(check: Check): string {
  const { signature: _signature, signer: _signer, ...body } = check;
  return JSON.stringify(body);
}
