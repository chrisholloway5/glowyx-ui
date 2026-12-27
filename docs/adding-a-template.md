# Adding a whole template

**This repository takes no new templates.** With 1.1.0, nine of the ten move to Pro, which every licence for commercial use includes. Software Product stays free for non-commercial use. This page says how the templates here are made.

A **template** is a finished site to start from: its own look, its pages, its words, made of the library's sections and pieces. It is a project in `templates/<id>/`, and people get it with one command, as a download, or section by section. A part of a page is a [section](adding-a-piece.md), and that is what most templates still need first.

## In short

```bash
npm run new -- template flower-shop      # writes the entry and the first files, and names what is left to do
npm run build                            # the package, once
node scripts/templates/build.ts flower-shop
npx playwright test --project=templates   # every page of every built template
node scripts/templates/try.ts flower-shop # as somebody gets it: unpacked, installed, built and opened
```

`build.ts` makes a site of plain files in `.templates/site/templates/flower-shop/`, in about ten seconds, with the package of this repository and not the one on npm.

## The files

**Written by `npm run sync`** from the entry, so never change them by hand. They are in Git, because people copy the folder as it is:

| File in `templates/<id>/` | Where it comes from |
|---|---|
| `package.json` | What its files import, in the versions that this repository tests |
| `content/look.ts`, `app/look.css`, `app/font-fallbacks.css` | `look` in the entry: the presets, and a pairing of fonts |
| `components/<section>/` | The sections that the entry names. The `-data` file, and a `-sample` file that stands in for a server, are the template's own: sync writes them once, and then leaves them |
| `lib/<id>.ts` or `.tsx` | Code that the package doesn't hold, such as `feed-xml` or `structured-data`. The entry names it in `libs` |
| `LICENSE`, `next.config.ts`, `lib/metadata.ts`, `app/sitemap.ts`, `app/share/…` and other shared files | `scripts/templates/base/` |

**Yours:**

| File | What it holds |
|---|---|
| `apps/docs/src/content/items/<id>.ts` | **The entry**: what it is for, its pages with their sections, its look, how to make it one's own |
| `content/site.ts` | The name, the address, and **one list of pages**, from which the menu, the footer, the titles, the site map and the pictures for shared links are made |
| `components/<section>/<section>-data.tsx` | The words and pictures of each section |
| `app/` | A page for each address, a page for wrong ones, `icon.svg` and `globals.css` |
| `README.md` | For whoever starts with it: the first ten minutes |

## Pictures of a product

A page that shows a product needs more than drawings. The screens of Software Product are in `scripts/media/software-site/`, made of our own components, and `node scripts/media/template.ts software-site` takes their pictures: by day and by night, whole and as a part that a phone shows in a size to read. They go to `public/product/` in the template, whose `components/product-picture.tsx` keeps their place while they load. For another template, put its screens in a folder of its name beside that one, and name them in `template.ts`.

## What a good one has

- **Words that could be true.** One invented business with its own prices, places and people, the same on every page. No filler, no praise of itself, no names or pictures of anybody real.
- **Each fact once.** A price stands in one file, and every page takes it from there.
- **A look of its own:** another pairing and another colour than the templates that are there. A test compares them.
- **A server only where it has to be one.** Our own copy of a template is a site of plain files. One with a route that answers, such as `app/api/chat/route.ts`, reads `process.env.NEXT_PUBLIC_WITHOUT_SERVER`, which `build.ts` sets, and lets the browser do there what the route would.
- **Every link leads somewhere**, forms say what happened, and nothing pretends: where a server is needed, the code says so in a comment, and the README too.

## Its page on the site

Nobody writes it. `/docs/templates/flower-shop/` is made of the entry and of the template's files: the site in a frame, its pages, what it is made of, how to get it, what to change first, the licence. The live site stands at `/templates/flower-shop/`. The command and the download show once npm has the version in the entry's `since`; until then the page says which version it waits for.

```bash
npm run docs:pictures -- flower-shop     # a picture of each page, by day and by night
npm run docs:build                       # the docs site with the live template in it
node scripts/docs/serve-out.ts           # look at it on port 4320
```

## What is checked by itself

`npm run sync` says what is wrong with an entry or its files, and `build.ts` stops at a type error. In a browser, every page of every template is opened, by day and by night, at 320, 768, 1280 and 1920 pixels, with text twice as large, with less motion and without a script. It has to have a title, a description and a picture of its own, links that lead somewhere, a visible focus, nothing in the console, nothing that jumps while it loads, and it must not be heavy. A pull request checks the templates that it touches, also through one of their pieces.

What only this template promises goes into a test of its own, `packages/ui/e2e/templates/<id>.spec.ts`.
