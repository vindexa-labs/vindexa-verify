# vindexa-verify

Check a signed Vindexa verdict without trusting the Vindexa server. Vindexa checks a seller on Robinhood Chain before an AI agent pays in USDG, and signs the result. This package recovers the signer of a check with EIP-191, compares it with the Vindexa signer and applies the age rules. It also tells you if a check allows a payment now, with the same rules as the app. A library, a CLI and one static page. The only runtime dependency is viem.

## Install

```sh
npm install https://github.com/vindexa-labs/vindexa-verify/releases/download/v0.5.0/vindexa-verify-0.5.0.tgz
```

Node 20 or later.

## What the signature covers

The API at https://dapp.vindexa.app returns a check like this (shortened):

```json
{
  "verdict": "pay",
  "reasons": [{ "code": "real_buyers", "level": "ok", "text": "204 real buyers paid this seller in USDG in the last 100,000 blocks." }],
  "seller": { "address": "0x8366a39CC670B4001A1121B8F6A443A643e40951", "isContract": true, "receipts": { "median": "21.752642" } },
  "amount": "5",
  "checkedAt": "2026-12-13T13:51:11.460Z",
  "signature": "0x33e4...1b",
  "signer": "0x3E8af3212f0F9ae728ea1F8AC35919B4EC75D40D"
}
```

The server signs `JSON.stringify(body)` with EIP-191 (personal_sign). `body` is the check without `signature` and `signer`, in the key order that the server sent.

**Do not re-order the keys.** Parse the JSON and give the object to the verifier as it is. A tool that sorts keys or rebuilds the object makes a different message, and the signature fails.

The Vindexa signer is `0x3E8af3212f0F9ae728ea1F8AC35919B4EC75D40D`. Confirm it with `GET https://dapp.vindexa.app/api/signer` or `fetchSigner()`.

## Use

```ts
import { canPay, fetchSigner, verifyCheck, VINDEXA_SIGNER } from "vindexa-verify";

const check = await res.json(); // keep the object as the server sent it

const v = await verifyCheck(check, { maxAgeMs: 5 * 60_000 });
// { valid, signer, recovered, verdict, ageMs, problems: string[] }
if (!v.valid) throw new Error(v.problems.join(" "));

const pay = await canPay(check);
// { ok, amount, seller, problems }
if (pay.ok) {
  // Send pay.amount USDG to pay.seller from the agent's own wallet.
}

console.log((await fetchSigner()) === VINDEXA_SIGNER); // true
```

### `verifyCheck(check, { signer?, maxAgeMs?, now? })`

- `signer`: the address you trust. Default: `VINDEXA_SIGNER`. Any letter case.
- `maxAgeMs`: a check older than this is not valid. Default: no limit.
- `now`: the time to compare with, in milliseconds. Default: `Date.now()`.

It returns `valid: true` only when `problems` is empty. The problems are:

| Problem | When |
|---|---|
| The signature does not match the check. | The recovered address is not the `signer` field of the check. A changed field or a changed key order gives this. |
| The signer is not the Vindexa signer. | The `signer` field is not the signer you trust. |
| The check is older than N seconds. | The check is older than `maxAgeMs`. |
| The check time is in the future. | `checkedAt` is after `now`. |
| The check time is not a valid date. | `checkedAt` is not a date. |
| The check does not have these fields: ... | A field of the check is missing: `verdict`, `reasons`, `seller`, `seller.address`, `amount`, `checkedAt`, `signature`, `signer`. |

`recovered` is the address that signed the message, or `null` when the signature is not 65 bytes of hex. `ageMs` is the time from `checkedAt` to `now`.

### `canPay(check, { signer?, now? })`

Returns `ok: true` only when all of these are true:

- the signer you trust signed the check;
- the verdict is `pay`;
- the check has an amount;
- the check is less than 10 minutes old (`PAY_WINDOW_MS`).

When `ok` is true, `amount` is the USDG amount and `seller` is the address that the check allows. Otherwise both are `null` and `problems` tells you why.

### Other exports

- `VINDEXA_SIGNER`, `VINDEXA_APP`, `PAY_WINDOW_MS`
- `fetchSigner(app?)`: reads the signer from `/api/signer`.
- `signedMessage(check)`: the exact string that the server signed.
- `recoverSigner(check)`: the address that signed the check, or `null`.
- `missingFields(check)`, `FIELDS`, `PROBLEM`, `PAY_PROBLEM`

## CLI

```sh
vindexa-verify <check.json|-> [--max-age <seconds>] [--signer <address>] [--pay] [--json]
```

Give `-` to read the check from standard input. Give `--pay` to also check that the check allows a payment now. Give `--json` to print the result as JSON.

```sh
curl -s -X POST https://dapp.vindexa.app/api/check \
  -H 'content-type: application/json' \
  -d '{"seller":"0x8366a39cc670b4001a1121b8f6a443a643e40951","amount":"500","rules":{"maxPerPurchase":"50"}}' \
  | npx vindexa-verify - --pay
```

```text
Valid. Vindexa signed this check.
Verdict:  stop
Seller:   0x8366a39CC670B4001A1121B8F6A443A643e40951
Amount:   500 USDG
Checked:  2026-12-13T13:51:17.621Z (401 s ago)
Signer:   0x3E8af3212f0F9ae728ea1F8AC35919B4EC75D40D
Pay:      not allowed
- The verdict is stop. Only a pay verdict gets a payment.
```

| Exit code | Meaning |
|---|---|
| 0 | The check is valid. With `--pay`, it also allows a payment now. |
| 1 | The signature is valid, but the check is too old or in the future. With `--pay`, the check does not allow a payment. |
| 2 | The signature is not valid, or another key signed the check. |
| 3 | Bad input: a file that cannot be read, JSON that is not an object, missing fields, a check time that is not a date, or bad arguments. |

## Page

`page/index.html` verifies a pasted check in your browser. It sends nothing to any server. Run `pnpm build` first, then open the file. The page loads `dist/verify.browser.js`, which has viem inside, so it works from a local file.

## Same result as dapp.vindexa.app

This package follows `src/worker/index.ts` of the app:

- `runCheck`: the server signs `JSON.stringify(body)`, where `body` is the check without `signature` and `signer`.
- `signedByUs`: the `signer` field must be the Vindexa signer, and the recovered address must be that signer.
- `preparePayment`: a payment needs a signed check, verdict `pay`, an amount, and a check made less than 10 minutes ago. `canPay` uses the same rules.

The app also has `POST /api/verify` and `POST /api/pay`. This package gives the same answers without a call to the server.

## Development

```sh
pnpm install
pnpm test        # offline, uses two real signed checks in tests/fixtures
pnpm test:live   # makes one fresh check on dapp.vindexa.app and verifies it
pnpm build
```

Docs: https://docs.vindexa.app

## License

Apache-2.0
