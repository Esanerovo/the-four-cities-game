# Coding rules

- Use strict TypeScript and ES modules. Prefer explicit types at public boundaries and inference for clear local values.
- Use `PascalCase` for classes and types, `camelCase` for functions and values, and descriptive constants. Name files after their main responsibility.
- Avoid `any`, unexplained casts, and non-null assertions. Validate values that originate outside a trusted module. Narrow types or fail with a useful message.
- Keep pure functions deterministic. Do not import Phaser, the DOM, timers, storage, or networking into shared movement rules.
- Store speeds, bounds, and ranges as named values. Explain units such as pixels per second. Normalize direction before applying speed.
- Let Arcade Physics integrate velocity. Do not also move the same physics body manually each frame without a documented reason.
- Use elapsed time for time-dependent behavior. Do not assume every display renders at the same frame rate.
- Keep scene setup, frame updates, and cleanup clear. Remove external event listeners when their owner is destroyed.
- Avoid new per-frame objects or DOM updates when stable state can be reused. Profile before adding pooling or complex optimization.
- Prefer readable modules to speculative abstraction. Extract systems when they have a real independent responsibility.
- Present recoverable errors clearly. Do not silently swallow failures or expose secrets in logs. Add fallback behavior only when its consequences are understood.
- Use DOM text APIs for plain text. Do not inject untrusted strings as HTML.
- Keep keyboard focus visible, menu buttons labeled, and gameplay paused during blocking overlays. Do not encode essential information using color alone.
- Use ESLint and Prettier. Formatting changes should not hide unrelated behavior changes.
- Add meaningful tests for rules and edge cases. Do not add tests that merely restate constants or implementation details.
- Update documentation when behavior or setup changes. Record architectural decisions once in `DECISIONS.md` and link to them.

Run the relevant checks from [TESTING.md](TESTING.md). Do not disable type, lint, or test failures simply to make checks appear successful.
