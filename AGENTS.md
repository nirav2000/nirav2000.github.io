# Private app onboarding — mandatory for new chats and agents

Before creating or publishing a private app, read the canonical [Apps private app registration guide](https://github.com/nirav2000/Apps/blob/main/PRIVATE-APP-REGISTRATION.md) and [Apps AGENTS.md](https://github.com/nirav2000/Apps/blob/main/AGENTS.md). Follow them even if the user simply says “create a private app”.

- This repository is public. Never add private source, resource files, credentials, or personal data; publish only approved public app shells from the private source.
- Use the existing `https://nirav2000.github.io/Apps/device-client.js` with the registered app ID. No separate authentication implementations, administrator token storage reads, or hardcoded Worker additions for standard private readers.
- Register via the [App Monitor Private app registry](https://nirav2000.github.io/Apps/app-monitor.html#appRegistration) or its administrator-only API. Use `until-revoked` for device approval by default.
- If an authenticated registration call is unavailable, supply the prefilled registration draft link described in the canonical guide; the owner confirms it. Do not claim that registration is complete before confirmation.
- Validate unauthenticated and wrong-scope denial, approval, persistence and revocation; preserve user identity and data permissions. Check guarded deployment before claiming success.
