# Security and trust boundaries

## Current local prototype

M1 is a static browser game served locally. It has no accounts, database, multiplayer server, payment flow, or valuable persistent state. Default development and preview bind to loopback. The explicitly selected `dev:mobile` and `preview:mobile` commands bind to all interfaces for private Wi-Fi phone testing. Stop these servers when finished. Preview is a local build check, not a production hosting plan.

Do not store API keys, passwords, tokens, or private data in client code or `public/`. Anything shipped to the browser can be read by a player. Vite variables exposed to client code are not secret storage. Keep environment files containing secrets out of version control, and provide only non-secret examples when needed.

Preserve the dependency lockfile. Review intentional dependency changes and their upstream notices. Use text insertion for plain UI text; never treat untrusted input as HTML or executable code. Report security findings with a minimal reproduction, avoiding credentials or personal data in logs.

## Future multiplayer

The server will validate movement limits, interaction range, combat, inventory, currency, purchases, rewards, and trades. A browser check improves responsiveness but is not an authority boundary. Validate message types, ranges, rates, identities, and state transitions; reject impossible actions.

Authentication and password hashing must use established maintained libraries. Database access belongs on the server, with parameterized queries, least-privilege credentials, migrations, and tested backups. Online transactions must be atomic and designed to resist duplicate/replayed requests.

Plan for disconnects, reconnects, rate limits, abuse reporting where relevant, and server failures before online release. Local save files are user-controlled and must not automatically confer online items or currency. Multiplayer and persistence require their own reviewed specifications before implementation.

## Local chapter persistence — 2026-10-11

The chapter save contains only fictional progress IDs and bounded trust values. It is user-controlled, not an authority for future online rewards. Version, size, prerequisites, evidence and trust are validated before use; invalid records are preserved until explicit reset. The UI inserts story strings as text. No real messages, identifying witness data, files or account information are collected or transmitted. Local storage does not provide secrecy or cross-device synchronization.
