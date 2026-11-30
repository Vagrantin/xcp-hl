# XCP-hl documentation (Hugo + Hextra)

Source of truth: `Vagrantin/xcp-hl/site/`. English, French, Japanese, Spanish and German share
one structure and use Hugo's native multilingual support. Each language has its
own, non-overlapping `contentDir` and every page has a `translationKey`.

The existing production site is <https://www.xcp-hl.org/>.
The migration preview is <https://xcp-hl.net/>, deployed by `Vagrantin/xcp-ce`
from a selected `xcp-hl` ref. `xcp-hl.org` was an earlier proposal and is not the
preview domain. See [CUTOVER.md](CUTOVER.md) before changing production or DNS.

The XOA-HL manual pages live in the Guides section (`content/*/docs/guides/`), next to
the Updates guide; the old `/docs/xoa-hl/` URLs are aliases. Their source and editorial policy are described in
[XOA-MANUAL.md](XOA-MANUAL.md) (#189). Its new deployment through `xcp-ce` is
documentation-only and does not require the old combined docs/RPM cutover.
The manual's glossary is tracked at `data/xoa_glossary.json`; release and status
data in that directory are generated. `build_docs.sh` validates the required
manual pages and translation source revisions before rendering the status table.
Current French/Japanese manual pages are reviewed by Vagrantin in both technical
and language roles. Exact source/body records live in `data/xoa_manual_reviews.json`;
the 2026-11-10 owner receipt and broader page snapshots are recorded in
`reviews/owner-content-approval-20261110.json`. Spanish/German translations added
for #290 were approved by Vagrantin on 2026-11-10 for technical and language
review, with exact revisions in the same manifest and the maintainer conversation
as approval source. Both locale-wide draft notices are disabled, and the reviewed
publication gate includes every translation locale. Later substantive changes
require new revision tracking; CI does not supply human approval. The beginner journey includes
first login, VM creation and full NFS backup/isolated restore; its release and
pending lab checks are in [XOA-BEGINNER-VALIDATION.md](XOA-BEGINNER-VALIDATION.md). Use
`python3 site/scripts/check_xoa_manual.py --require-reviewed` as the reviewed
publication gate; preview builds allow draft translations.
`XOA_PUBLICATION_MODE=reviewed` applies the same gate inside `build_docs.sh`.
See [TRANSLATION-REVIEW.md](TRANSLATION-REVIEW.md) for the complete review queue,
revision-bound evidence, urgent corrections and shared UI glossary export.
The proposed release-scoped task/chapter inventory and acceptance gaps are in
[XOA-FEATURE-INVENTORY.md](XOA-FEATURE-INVENTORY.md) (D0 #195). Source visibility,
existing preview coverage and installed-appliance acceptance are separate states.

## Build and validation

Documentation previews require Hugo **extended 0.151.0**, Go **1.24.7** and
Python 3. These are documentation-only builds; product RPM/ISO builds stay in CI.
The theme is pinned to Hextra 0.12.3 in `go.mod`/`go.sum`. FlexSearch is vendored
in `assets/js/` with its Apache-2.0 license. Rendering needs no live API calls;
initial Hugo module resolution needs network access unless cached.

From the repository root, choose a new output directory:

```bash
site/scripts/build_docs.sh https://www.xcp-hl.org/ /tmp/docs-pages
site/scripts/build_docs.sh https://docs.example.org/ /tmp/docs-standalone
python3 -m http.server 8000 --directory /tmp/docs-standalone
```

The script checks translation structure, missing translations/screenshots,
duplicate output paths, every language switcher, local assets, internal links
and fragments, language alternates, and old Jekyll paths/explicit anchors.
CI also exercises real browser interactions and requires mobile Lighthouse
performance and accessibility scores of at least 95 on 19 entry/task pages in
each language (95 audits). `browser_accessibility.cjs` separately exercises
keyboard navigation, 720/320 CSS-pixel reflow and 200% root text resizing;
see [ACCESSIBILITY-VALIDATION.md](ACCESSIBILITY-VALIDATION.md) for scope and limits. The
browser job installs Japanese fonts explicitly so captured text is readable. JSON reports and screenshots are
uploaded as `docs-browser-evidence`. Local results are lab measurements, not
measurements of the deployed Pages service. The Lighthouse fixture uses HTTP
gzip (`serve_docs.py`); enable text compression on a standalone host and repeat
the measurements on the actual staging endpoint before cutover. Plain HTTP
serving was also checked for functional compatibility.
It refuses to overwrite an existing output directory. `check_legacy_urls.py`
validates the frozen legacy page and anchor inventory in
`site/assets/legacy-urls.json`, recorded from the Jekyll source tree at
`fd949ed` before it was retired on 2026-11-11.

CI also uploads each build's `xoa-review-queue-*` JSON (including check failures)
and `xoa-glossary-*` export. Queue generation never changes front matter or human
review records. The default preview permits current drafts; reviewed publication
requires current evidence for every required manual translation.

`.github/workflows/docs-hugo.yml` validates both URL shapes and uploads
`docs-pages.tar.gz` and `docs-standalone.tar.gz`, each with a SHA256 file.
These artifacts contain **documentation only**, not the signed yum repository.
A standalone bundle must be built for its actual public URL and served by an
HTTP server with directory indexes (`index.html`); it is not a `file://` bundle.
No rewrite rules or third-party assets are needed. Search is local to the bundle.

## Production publishing

`pages.yml` is the only workflow allowed to publish production Pages. It builds
and checks Hugo before assembling the signed yum repository, then uploads both
as **one** artifact. A final gate rejects missing RPMs, metadata, signature,
bootstrap repository configuration or public key. A standalone documentation
artifact must never replace this combined production artifact.

The proposed Hugo workflow becomes active only after the migration is merged.
Keep this distinction explicit when reporting a successful preview build.

## Release data and curated pages

`docs/_data/changelog.json` is the future release-publisher input for the
generated changelog. The documentation build stages it from `main` (or from
the checkout with `RELEASE_DATA_REF=local`), validates its schema, and renders
the same release rows in EN/FR/JA/ES/DE. The checked-in empty list keeps the curated
archive visible until a publisher writes the first row. Each row has exactly
`repository` (`xcp-ng-ce-iso` or `build-xoa-hl`), `tag`, ISO-style `date`,
`channel` (`stable` or `candidate`), nonempty `components` with repository and
version, and `changes` with repository, English PR title and a matching GitHub
PR URL. The publisher must write one row per release, skip existing identities,
and use `skip-changelog` to omit housekeeping PRs. `test_changelog.py` covers
the consumer contract; a publisher end-to-end test is still required in #268.

`docs/_data/releases.yml` and `docs/_data/xoa_releases.yml` remain the committed
inputs written by the existing release publisher. **Do not move them at cutover.**
`build_docs.sh` stages a real copy under gitignored `site/data/`; symlinks outside
the Hugo source directory do not work reliably.

Since #265 the build fetches both files from `main`, whatever ref it builds,
because the publisher only writes rows there. `RELEASE_DATA_REF=<ref>` selects
another ref; `RELEASE_DATA_REF=local` uses the checkout's own copies. If the fetch
fails, the build warns and uses the checkout's copies.

Homepage badges, ISO download/checksum/signature links, verification commands and
Features release details show the **latest stable** ISO: the release GitHub marks
`Latest`, which is never a pre-release candidate (#154). The build resolves it into
`site/data/latest_release.yml`; `layouts/_partials/latest-iso-release.html` picks
that row. Without network access, or before the matrix has a row for that tag, the
newest row is shown and the build prints a warning. Release matrices list every
recorded row. A build reflects the data at build time; it is not a browser-time
query of GitHub.

Per the explicit decision in #109, Known limitations and Roadmap remain curated.
The Roadmap identifies itself as an engineering backlog and carries a review
date. Refresh it when issues close; the linked GitHub list is the live status.
Do not imply that a package's inclusion in a matrix proves tested compatibility.

## Editing and translations

- Edit all five languages together; `check_translation_parity.py` checks
  structure and links, not linguistic quality.
- Keep existing heading IDs when renaming a section. Goldmark uses `{#id}`,
  not kramdown's `{: #id }`. Do not put shortcodes inside headings.
- Use `/docs/...` links for pages; Hextra resolves them for the current language
  and base path. Translated alias values must explicitly include their locale prefix
  (`/fr/`, `/ja/`, `/es/` or `/de/`); aliases are not automatically language-prefixed.
- `assets/legacy-home.json` records the old homepage fragments observed on
  production. The small `legacy-home` shortcode forwards them to Getting Started,
  with visible destination links as a no-JavaScript fallback. `layouts/alias.html`
  preserves fragments on old `.html` URLs; meta refresh alone drops them in Chromium.
- Installation photos are original assets from the author's blog, reused at the
  request in #133. Attribution and source revision are in
  `assets/images/install/README.md`. They illustrate upstream 8.3, not a verified
  run of the current XCP-hl installer.
- `architecture-{en,fr,ja,es,de}.svg` are local, accessible, translated diagrams.
- Hextra 0.12.3 overrides: `layouts/_partials/navbar.html` adds font controls;
  `language-switch.html` and `theme-toggle.html` preserve visible accessible
  names; `breadcrumb.html` wraps complete links with minimum 24px targets;
  `layouts/_shortcodes/hextra/feature-card.html` uses H2 after the hero H1.
  Compare these files with upstream when upgrading the theme. The font restore runs in the
  head script before paint. `custom/head-end.html` adds `hreflang` alternates.
- Core reading/navigation works without JavaScript. Theme/font preference,
  mobile menu, local search and automatic legacy-fragment forwarding use small
  local scripts. No external browser services or analytics are required.

## Evidence for the readiness changes

- `Vagrantin/xcp-hl@0f81b5b`: migrated site, screenshot assets and original content.
- `Vagrantin/xcp-hl@88b2574`: ISO release matrix includes `v8.3-ce38`.
- `Vagrantin/xoa-hl@6ca485d443a8bfd87c4142c9a66b3983bd158604`
  (`v5.113.2_e281c536-ce20`): `UPSTREAM_XO`, `patches/menu-hide-items.patch`,
  `patches/xoa-hl-update-api.patch`, `SOURCES/xoa-hl-update.sh`, and
  `docs/automatic-updates.md` substantiate the scoped XOA-hl descriptions.
- `Vagrantin/xolite-ce@e9234ed562b7df53c2dde87fd81ab249bbc20110/README.md`:
  deployment image choices and runtime image resolution.
- `Vagrantin/blog@b25cb75bd81a1f8f9f8ada4ead2fca5dcec2ff06/20260107/`:
  installation walkthrough and photographs.

Historical migration decisions remain in #60. They do not belong on the public
documentation landing page. Planned build/QA/contribution sections can be added
as real content becomes available; empty placeholders are not a release gate.
