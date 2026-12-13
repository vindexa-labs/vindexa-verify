# Changelog

## v0.5.0

- `verifyCheck`: recovers the signer of a check with EIP-191 from `JSON.stringify` of the check without `signature` and `signer`, in the key order the server sent. Problems: signature does not match, signer is not the Vindexa signer, older than `maxAgeMs`, time in the future, time not a date, missing fields.
- `canPay`: the rules of `preparePayment` on dapp.vindexa.app. A Vindexa signature, verdict `pay`, an amount, and less than 10 minutes old. Returns the USDG amount and the seller.
- `VINDEXA_SIGNER` and `fetchSigner` to read the live signer from `/api/signer`.
- `signedMessage`, `recoverSigner`, `missingFields`.
- CLI `vindexa-verify <check.json|-> [--max-age <seconds>] [--signer <address>] [--pay] [--json]` with exit codes 0, 1, 2 and 3.
- `page/index.html`: verifies a pasted check in the browser with `dist/verify.browser.js`. Sends nothing to any server.
