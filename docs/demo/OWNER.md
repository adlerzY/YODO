# Curate the public demo fixture

Edit `fixture.mjs` in the public showcase checkout. Use synthetic entries only, never private backups. Each entry needs a unique ID, ISO date, kind, category and both localized titles/bodies. Canvas nodes refer to entries by ID; positions are percentages and edges are pairs of node IDs. The anchor chooses the initial calendar date. Body formatting supports headings, paragraphs and bullet lists.

The lightweight GitHub Pages fallback has no server, accounts, browser persistence, analytics or mutation controls. Visitors only navigate and read. Deploy `docs` as the static root; relative assets also work at a project-subpath such as `/YODO/`.
The combined Vercel build (`npm run build:showcase`) uses the same fixture in the actual YODO app at `/demo/`. Visitors can try edits; only their own browser stores them. The canonical fixture, owner workspace, and other browsers never change. The old `/playground/` URL redirects to the demo. Either locale is available via `?lang=fa` or `?lang=en`. Dates are shifted relative to the fixture anchor so the example remains relevant on the calendar.

Run `node --test scripts/check-showcase-output.mjs` after building to verify the single application output, its static assets, and the old-route redirect.
