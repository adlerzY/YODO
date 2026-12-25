# Public workspace data compatibility

The static public app is local-first. Its published /demo/ edition deliberately retains the original /playground browser-storage namespace: `desk-pages:/playground:yodo-personal-desk-v1`. Never rename it or silently migrate existing records during a release. Every browser and origin has independent storage; the legacy /playground/ URL redirects to /demo/ without changing the namespace.

- A fresh public demo may contain the fictional sample fixture. Existing stored workspaces must be read as-is; do not re-seed on refresh or update.
- Maintain item IDs, dates, recurrence rules, completion/skip history, links and recovery data. Continue creates a pending occurrence of the existing task, not a second task record.
- Keep the hosted site static and self-contained. No private accounts, private workspace data, tokens, server endpoints or production database configuration in the public artifact. The optional self-hosted cloud features are separate.
- Run `npm run build:showcase` before publishing. The prebuild test suite checks scheduling and storage; output checks verify the stable namespace and absence of online endpoints.
- Test with synthetic fixtures in an isolated browser context. Never use a real user's browser workspace as test data. Recommend exporting a private JSON backup before changing device, browser profile or origin.
