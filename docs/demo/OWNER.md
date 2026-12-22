# Curate the read-only demo

Edit `fixture.mjs` in the public showcase checkout. Use synthetic entries only, never private backups. Each entry needs a unique ID, ISO date, kind, category and both localized titles/bodies. Canvas nodes refer to entries by ID; positions are percentages and edges are pairs of node IDs. The anchor chooses the initial calendar date. Body formatting supports headings, paragraphs and bullet lists.

This view has no server, accounts, browser persistence, analytics or mutation controls. Visitors only navigate and read. Deploy `docs` as the static root; relative assets also work at a project-subpath such as `/YODO/`.
The combined Vercel build (`npm run build:showcase`) uses the same fixture in the actual YODO app at `/demo/` and `/playground/`. The demo is read-only and does not use browser persistence; the playground is editable and isolated in its own local browser storage namespace. Either locale is available via `?lang=fa` or `?lang=en`. Dates are shifted relative to the fixture anchor so the example remains relevant on the calendar. No changes are sent to the owner or shared with other browsers.

Run `node --test scripts/check-showcase-output.mjs` after building to verify the two application outputs and their offline assets.
