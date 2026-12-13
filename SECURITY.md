# Security

Report a vulnerability privately with GitHub: open the Security tab of this repo and click "Report a vulnerability". This opens a private security advisory. Do not open a public issue with the details.

Include what you found, how to reproduce it and what it affects. We reply within a few days.

In scope: a check that `verifyCheck` accepts but Vindexa did not sign, a changed check that still passes, a check that `canPay` allows but `preparePayment` on dapp.vindexa.app refuses, input that crashes or hangs the library, the CLI or the page, and data sent anywhere other than dapp.vindexa.app.

vindexa-verify only reads. It never asks for a private key, never signs and never sends a transaction. It needs no API keys and writes nothing to disk. The page sends nothing to any server.
