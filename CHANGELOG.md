# Changelog

## Unreleased

- Move or continue individual and selected tasks on today, tomorrow or a custom date, preserving history, recurring rules and undo.
- Faster monthly calendar indexing, early font loading, and smaller unchanged cloud checks for optional self-hosted sync.
- Run regression tests before the hosted showcase build; preserve existing browser-local storage and keep the public demo isolated from all private workspaces.


## v0.1.0 — First public preview

- Bilingual workspace with Gregorian and Jalali calendars, annual activity view, recurring tasks, Markdown knowledge bank and visual canvas.
- Workspace tabs, folder navigation, bookmarks, search, backup/recovery and custom day icons.
- Responsive tablet and mobile polish, keyboard-safe layout, PWA icon assets and safer storage handling.
- Separate, read-only public demonstration with fictional sample data, search, calendar navigation, note reading, canvas pan/zoom and archive.
- Public showcase is hosted on GitHub Pages and static Vercel; neither reads from nor writes to any private production workspace.
- 191 local model and demo tests passed. Browser checks of the public demo verified Persian/Jalali calendar, note reading, canvas tools, language switching and English search.

The public preview is intentionally isolated from personal accounts. Self-hosting setup and data ownership details are in README.md.