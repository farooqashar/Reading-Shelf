# What Ashar has been reading

A small static site that shows everything I've clipped into my Obsidian vault
([farooqashar/ashar-obsidian-vault](https://github.com/farooqashar/ashar-obsidian-vault)):
a bookshelf of every page (one spine per clipping, colored by topic, grouped by month),
followed by a searchable, filterable reading log. It rebuilds itself whenever the vault changes.

Only metadata is published — title, link, site, description, tags and dates. The full
clipped article text stays in the vault. The description is the note's frontmatter
`description`; a note without one gets the first ~220 characters of its text as its
description (on the site, in search and in the RSS feed) unless `excerptFallback` is off.

## How it works

```
Obsidian ──obsidian-git push──▶ vault repo ──GitHub Action──▶ build hook (Netlify/Vercel)
                                                                     │
                       site repo (this) ◀── build clones the vault ──┘
                                                │
                                   dist/  index.html, data.json, feed.xml
```

- `scripts/build.mjs` shallow-clones the vault, reads every note under `Clippings/`,
  and writes `dist/` (static site + `data.json` + an RSS `feed.xml`). A clipping needs a
  `created: YYYY-MM-DD` date to appear; the build names any note it skips for lacking one,
  and fails without writing `dist/` if it ends up with no clippings to publish, so a broken
  vault checkout can't wipe the site (see [Emptying the shelf](#emptying-the-shelf)).
- `vault-workflow/notify-reading-site.yml` goes in the **vault** repo and pings the host's
  build hook whenever something under `Clippings/` changes.
- `.github/workflows/refresh.yml` in **this** repo rebuilds daily as a safety net.

## Run it locally

```bash
npm install
npm run dev                       # clones the vault from GitHub, builds, serves on :4321
VAULT_DIR=~/path/to/vault npm run dev   # or build from a local copy of the vault
```

## Deploy

It's a static site, so any static host works. Configs are included for Netlify and Vercel.

**Netlify**
1. Add new site → Import from Git → pick this repo. `netlify.toml` sets the build
   (`npm run build`, publish `dist`, Node 22).
2. Site configuration → Build & deploy → **Build hooks** → add one for `main`. Copy the URL.

**Vercel**
1. Import this repo. `vercel.json` sets the build command and `dist/` output.
2. Project → Settings → Git → **Deploy Hooks** → create one for `main`. Copy the URL.

**Then, for either host**
3. Add the hook URL as a secret named `DEPLOY_HOOK` in **both** repos
   (Settings → Secrets and variables → Actions).
4. Copy `vault-workflow/notify-reading-site.yml` into the vault repo at
   `.github/workflows/notify-reading-site.yml` and push.
5. Optional: add a custom domain (e.g. `reading.asharfarooq.xyz`) and update `siteUrl`
   in `site.config.json` so the RSS links are right.

## Keeping things off the site

Edit `site.config.json`:

| Setting | What it hides |
| --- | --- |
| `exclude.domains` | Any clipping whose link, title, author or published description (including the excerpt fallback) mentions the domain (e.g. `sant.ai`) |
| `exclude.titleContains` | Titles containing a phrase |
| `exclude.folders` | Whole vault folders (e.g. `"NYC-Local"`) |
| `exclude.tags` | Notes tagged `private` or `draft` (a leading `#` and letter case are ignored, so `#Private` counts) |

Or, per note, add `publish: false` to its frontmatter in Obsidian.

Each published clipping's description is its frontmatter `description`. When a note has
none, the build uses the first ~220 characters of the note's text instead (code blocks,
images, links and headings stripped), and that excerpt is shown on the site, searchable and
sent out in `feed.xml`. Set `"excerptFallback": false` in `site.config.json` to publish an
empty description for those notes, so no note text leaves the vault.

Folder names map to the labels and colors on the site via `categories` in the config; a new
vault folder shows up automatically with its folder name until you give it a label (and a
color in `src/styles.css`, under "topic colors").

## Emptying the shelf

If every clipping ends up hidden (by the settings above, `publish: false`, or a missing
`created` date), the build fails on purpose and the host keeps serving the last build. To
publish an empty shelf deliberately, set the environment variable `ALLOW_EMPTY_SHELF=1` in
the host's build settings (Netlify: Site configuration → Environment variables; Vercel:
Settings → Environment Variables) and rebuild, or run `ALLOW_EMPTY_SHELF=1 npm run build`
locally. Remove it again afterwards so the guard is back on.
