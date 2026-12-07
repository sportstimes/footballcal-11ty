# AGENTS.md — working knowledge for Football Cal

Notes for any coding agent (Claude, Codex, Jules, Cursor…) working on this
repo. `CLAUDE.md` covers the content model, the indexing policy and the
changelog rule. This file covers **how the site behaves in production**, how to
check it, and traps found along the way. It was first written 2026-12-07 from a
Google Search Console page-indexing review, the live site and the Cloudflare
account.

## Production setup (Cloudflare)

- **Cloudflare Pages project `footballcal`** in the "Unstyled" account.
  - It builds from the GitHub repo `sportstimes/footballcal-11ty`.
  - Production branch is `main`.
  - Build command is `npx @11ty/eleventy` and output is `dist`. This is fine:
    `css.11ty.js` already runs PostCSS, so `npm run build`'s `postbuild` step is
    redundant.
  - Previews are built for **every branch** at `<branch>.footballcal.pages.dev`.
    `src/_headers` noindexes all `*.pages.dev` hosts.
  - **No environment variables are set**, so AdSense doesn't render until
    issue #56 is done.
  - Inspect it with `cf pages projects get footballcal` and
    `cf pages projects deployments list footballcal`.
- **DNS / zone `footballcal.com`:**
  - The apex is a proxied CNAME to `footballcal.pages.dev`.
  - `www` is a proxied CNAME to the apex. A zone redirect rule
    (`http_request_dynamic_redirect` phase, "Redirect www to apex") 301s
    `www` to the apex, keeping the path and query. It was added 2026-12-07;
    before that `www` returned 522.
  - `ics.footballcal.com` is a **Worker custom domain** for Worker
    `footballcal-ics`. It isn't a Page Rule or redirect rule, so it doesn't
    show up in rulesets. It sends a `calendar_fetched` event to PostHog
    (`distinct_id` = visitor IP) and **302s** to
    `https://footballcal.com<path><query>`. It uses a 302, not a 301, so
    calendar apps keep polling through it and stay counted. Until 2026-12-07
    it pointed at `sportstimes.github.io<path>`, which 404s.
- **GitHub Pages is retired.** The workflow and `CNAME` were removed in the
  SEO PR. `sportstimes.github.io/footballcal-11ty/` used to 301 to
  footballcal.com.
- `robots.txt` comes from the repo (`src/robots.njk`). Cloudflare's managed
  content-signals block may be added in front of it at the edge.
- `src/_data/config.js` picks `baseUrl` from env vars, and the **last match
  wins**. Canonical links, the sitemap and `robots.txt` deliberately use
  `site.url` instead, which is always `https://footballcal.com`. Build locally
  with `URL=https://footballcal.com npx @11ty/eleventy`.

## SEO mechanics and traps

- **Tag pages paginate over `collections`**, and Eleventy only adds the
  *first* such page to `collections.all`. Anything that needs every tag page,
  like the sitemap, must loop over `collections` by tag name. Don't rely on
  `collections.all`.
- `src/_layouts/` isn't the only layout source: `src/_data/layout.js` sets
  `default.njk` as a **global default layout**. Non-HTML Nunjucks templates
  (`robots.njk`, `sitemap.njk`) need `layout: null`, or they get wrapped in
  the site's HTML.
- Use the `tagUrl` filter for links to tag and competition pages. Competition
  hubs can be nested (`/efl/derby-county/`), and building `/<tag | slugify>/`
  by hand caused 404s.
- Tags have no type field. Indexable tags are competitions, keys in
  `teams.js`, and names in `src/_data/cities.json`. You can't infer a city
  from `venues.js`: its `city` field doesn't match the tag (e.g. the `Dallas`
  tag), and EURO 2025 tags use stadium names ("Stadion Wankdorf, Bern").
- Some tag spellings are duplicated across competitions:
  `Turkey`/`Türkiye`, `Czechia`/`Czech Republic`, `DR Congo`/`Congo DR`,
  `Frankfurt`/`Frankfurt am Main`, `Final`/`Finals`,
  `Semi Final`/`Semi Finals`, `Quarter Final`/`Quarter Finals`. These will be
  merged in a follow-up ("PR 2"). Until then, both team variants are indexed.
- Redirects: `redirectFrom` in game frontmatter produces `_redirects` lines,
  which Cloudflare serves as 301s. The old meta-refresh HTML stubs were removed.
- Internal links need a trailing slash. Cloudflare 308s `/foo` to `/foo/`.

## Remaining known issues

- The site is static and only rebuilds on push, so date-relative output
  freezes at build time. JSON-LD `eventStatus` is always `EventScheduled`, and
  the "Days ago" figure goes stale.
- PostHog loads before cookie consent; see issue #55. The `ics.` Worker also
  uses the visitor IP as `distinct_id`.
- Derby County only has August and September 2026 fixtures; see issue #54.
- Older game pages are thin. EURO 2020 games have a one-sentence body, which
  explains the "Crawled – currently not indexed" entries in Search Console.

## Performance notes

- A full build takes about 27s and writes about 1,050 files. Most of the cost
  is likely `og-images.11ty.js` rendering about 244 PNGs with Satori and resvg
  on every build, with no cache.
- Every page inlines a base64 PNG logo (about 2.5 KB), loads PostHog and the
  Buy Me a Coffee widget, and loads AdSense when configured. Game pages embed
  an OpenStreetMap iframe (lazy).

## Verifying a build

```bash
URL=https://footballcal.com npx @11ty/eleventy --quiet
grep -rl 'content="noindex' --include='*.html' dist   # should only list group/round/stadium/league tags
grep -c '<loc>' dist/sitemap.xml                      # should equal the number of indexable index.html pages
```

To catch broken internal links, walk the `href`s in `dist/**/*.html` and
resolve each against `dist/` and `dist/_redirects`. Expect zero misses and
zero links without a trailing slash.

## Working conventions

- `CLAUDE.md` requires a changelog entry in `src/_content/changelog/` with
  every commit. A Stop hook (`scripts/check-changelog.sh`) warns if one is
  missing.
- `.claude/skills/efl-club-calendar/` is the project skill for adding EFL
  clubs and fixtures.
- `get-fixtures.py` (untracked, at the repo root) scrapes a third-party World
  Cup schedule. It is not part of the build.
