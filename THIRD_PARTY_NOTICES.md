# Third-party assets and public release

- **Vazirmatn Medium** — Copyright 2015 The Vazirmatn Project Authors. Distributed under SIL Open Font License 1.1; the upstream license is included in [public/fonts/OFL-Vazirmatn.txt](public/fonts/OFL-Vazirmatn.txt). Upstream: https://github.com/rastikerdar/vazirmatn
- The original character illustrations (`v1.svg` and `t3-star.svg`) have no verified redistribution provenance in this checkout. The previous gift illustration is also excluded. The replacement sprout, orbit and parcel symbols use new SVG geometry. Stable icon IDs keep existing day labels and imports working.
- Local documentation screenshots are ignored by Git and excluded from Pages. The local Next.js server can still serve files in `public/`. Use a clean checkout for hosting and only add screenshots made with synthetic data after review.
- Dependencies retain their respective licenses; see `package-lock.json`. This notice does not grant a license to the application's source code.

## Before public release

- Choose a project license that reflects the owner's intended reuse terms.
- Review the actual staged file list. Check staged files for credentials, personal backups, and private screenshots. Never include a browser export, environment file, database dump, or a personal icon file in a public commit.
- Verify static mode serves the app shell only; each browser starts with a separate local workspace. No data should be uploaded to a repository or a server implicitly.


- Lion and Sun language flag: ConflictFan, CC0 1.0, https://commons.wikimedia.org/wiki/File:Lion_and_Sun_flag_(historical).svg (used as the Persian language icon).
