# Mastodon Operations Lab — Docusaurus site

This folder builds the public bilingual operations documentation site. It does **not** replace the GitHub README or alter the production Mastodon server.

## Try locally

Prerequisite: Node.js 20+ and npm.

```bash
cd site
npm install
npm run start
# In a second terminal: npm run build
```

The published GitHub Pages site is `https://thanksstevenkim.github.io/mastodon-lab/`, with Korean at `/mastodon-lab/ko/`. The Pages workflow deploys main; pull-request builds do not deploy.

## Design

- Home: restrained engineering journal with a list of selected records, not handbook-style large navigation cards.
- Incidents: incident-themed layout; SUP-0014 has a short, explicitly non-exhaustive timeline.
- Runbooks: procedure-themed layout; the upgrade runbook has a *local-only* prerequisite checklist. Ticks are not saved and never authorize deployment.
- Update logs: release-log styling with section boundaries.
- Operations: quieter, long-form journal typography.

The site wraps the default Docusaurus `DocItem/Content` theme component. **Source Markdown files are not copied or moved**: Docusaurus reads `../incidents`, `../runbooks`, `../update-log`, and `../operations` directly. Existing GitHub file URLs remain intact.

The site supports EN/KO navigation and full translations for selected records. The Korean view explicitly marks unchanged legacy records without a Korean locale file.

## Boundaries

- Original Markdown files remain authoritative; UI panels summarize only selected observed details.
- The build-only pull-request workflow performs no deployment; the Pages workflow publishes after the guard and both locale builds pass.

## Korean interface translations

- Keep the original English Markdown and all document IDs unchanged.
- The Korean navbar/footer and sidebar labels are stored in the standard Docusaurus JSON dictionaries under `i18n/ko/`. Sidebar document keys use the stable document ID, not the English title. The Korean labels are navigation titles, not claims of a translated document body.
- Docusaurus supplies its standard localized theme controls. Custom landing-page and prototype panel copy is maintained in the existing locale-aware React components.
- When adding a document, add its Korean navigation label in `docusaurus-plugin-content-docs/current.json` (use the sidebar name `updates` for `update-log/`). A missing Korean title fails the bilingual guard.
- Translated Markdown goes in `i18n/ko/docusaurus-plugin-content-docs/current/` with the same relative path. Preserve commands, IDs, links, and the distinction between observations and hypotheses. New and changed public records require both languages. See [contributing guidelines](../CONTRIBUTING.md).

## First translated records

The first four Korean bodies preserve source document IDs and section anchors. Fenced command/output blocks are copied verbatim from the corresponding English source. The source revision for this batch is `0c91976b4687af64ae4fdb0dc6087a1f5bea3f49`. The English source remains authoritative; review the corresponding translation when its source changes. The site identifies untranslated records separately.

Relative Markdown links between translated and fallback records are normalized to content-root references by `plugins/record-links.mjs` before Docusaurus resolves them. Its normal locale-aware resolution and strict broken-link check remain enabled; source Markdown and link targets are unchanged. The normalization test covers both source directories and preserves query/fragment suffixes.

The featured SUP-0014 incident retains its original Markdown field headings. During site compilation, `plugins/incident-headings.mjs` converts subsequent H1 fields to H2, so the classic theme generates section anchors and TOC entries in both locales. The first source title is unchanged.

## Bilingual documentation guard

The policy adopted from the 19-pair / 41-legacy inventory pins unchanged legacy source blobs and records reviewed English/Korean pair fingerprints in `bilingual-docs.json`. Use `node site/scripts/check-bilingual-docs.mjs --record operations/example.md` from the repository root after reviewing both bodies, then run the guard and its tests as described in the contributing guidelines. The guard requires full Git history, runs on every PR without path filters, and also runs before GitHub Pages publication. It checks structural parity for changed/new pairs, not semantic translation quality. Existing records are not rewritten by the policy adoption.
