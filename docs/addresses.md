# The site's addresses

GitHub Pages serves 1 GB from one repository, and the site grows with every piece. So a part of it can stand at a second address, live.glowyx-ui.com, which another repository serves. Until the variable `LIVE_URL` is set, there is no second address: everything is built for glowyx-ui.com, and the steps for the second one are left out.

## What stands where

| At glowyx-ui.com, always | At the second address, once it is set |
|---|---|
| Every page of the docs, the landing page, sections alone in a window (`/blocks/…`) | Each whole template as a site of its own (`/templates/<id>/…`) |
| The registry (`/r/…`), the archives (`/templates/<id>.zip`, `/icons/*.zip`), Markdown, `llms.txt`, `sitemap.xml` | Fonts to look at (`/fonts/…`), coloured code (`/code/…`), the lists of icons (`/icons/….json`) |

The table for the code is in `apps/docs/src/content/addresses.ts`. It follows three rules:

- **What people save or type into a tool stays.** GitHub Pages can't redirect. A page can leave one behind that leads on, and a file can't, so `npx shadcn add` would fail at an old address.
- **What search engines should find stays.** The live templates are `noindex` and not in the sitemap, so they lose nothing.
- **What a page of ours looks into stays.** The page about a section reads the height of the section in its frame, which a browser allows only at the same address. A live template and the page around it send each other messages instead: `apps/docs/src/site/live-talk.ts` and `scripts/docs/live-talk.ts`.

## How it gets online

`npm run docs:build` builds the site as one, and then `scripts/docs/other-addresses.ts` moves the files of the second address to `apps/docs/out-live`. Each live page leaves one in its old place that leads on. The check for dead links follows the links from one address to the other, and `scripts/docs/limits.ts` holds each address against 900 MB.

[docs.yml](../.github/workflows/docs.yml) puts the second address online first, waits until it has the new files, and only then puts the docs online. When the second one fails, the docs stay as they are too, so no page leads to something that isn't there yet. The other repository has one commit, which each deploy replaces. Don't change anything there by hand.

| In the settings of this repository | What it is |
|---|---|
| Variable `LIVE_URL` | `https://live.glowyx-ui.com`, without a stroke at the end. It is the switch |
| Variable `LIVE_REPOSITORY` | The owner and the name of the repository that serves it |
| Secret `LIVE_DEPLOY_KEY`, in the environment `github-pages` | The private half of a deploy key that may write to that repository and to no other |

The other repository serves its branch `main` from the root (**Settings → Pages → Deploy from a branch**), and has the subdomain as its custom domain.

**To go back to one address,** delete the variable `LIVE_URL` and run **Actions → Docs site** on `main`. That works as long as all of it together is within 900 MB: `limits.ts` stops the build otherwise. Leave the other repository as it is, because people have links to it.

## Look at both on your machine

```bash
NEXT_PUBLIC_LIVE_URL=http://127.0.0.1:4330 npm run docs:build
node scripts/docs/serve-out.ts           # the docs on port 4320, the second address on 4330
```

For the browser tests, set the same variable: `NEXT_PUBLIC_LIVE_URL=http://127.0.0.1:4330 npx playwright test --project=docs`. CI does so by itself once `LIVE_URL` is set.

## A third address

1. In `apps/docs/src/content/addresses.ts`, give `addresses` another name with a variable of its own, such as `files` with `NEXT_PUBLIC_FILES_URL`, and let the parts that go there say `at: "files"`.
2. Hand the variable on in `apps/docs/next.config.ts`, so that the pages know it too.
3. In `docs.yml`, do for it what is done for the second one: the variable in the build, an artifact with `apps/docs/out-files`, a job with `put-online.ts`, and its name in `needs` and `if` of **Deploy to GitHub Pages**. In `ci.yml`, set the variable to `http://127.0.0.1:4331` in both jobs and add the folder to the artifact: `serve-out.ts` gives each address the next port. `scripts/repo/workflows.test.ts` says what may not be missing.
4. Set up the repository, the subdomain, the key and the variables as for the second one.

Splitting, the links, the check for dead links, the limits and the server for the tests follow from the first step. Move the fonts, the code and the lists of icons before anything else: only pages of ours ask for them, so nobody has saved their addresses. The templates should keep theirs.
