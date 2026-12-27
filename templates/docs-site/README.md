# Nibfarer, a handbook for a product

A Next.js app with TypeScript and Tailwind CSS, made of the sections and components of [Glowyx UI](https://glowyx-ui.com). Every page of the handbook is a Markdown file.

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It runs without a key, an account or a server, the search included.

## Write a sheet

`content/handbook/3/2-guides/1-plot-an-svg-file.md` is the page `/docs/guides/plot-an-svg-file`: the version, the chapter, the sheet. The numbers in front give the order and stand nowhere in an address, so you can move a sheet without breaking a link. The list beside the text, the first page, the search, the sitemap and the way to the next sheet follow the files by themselves.

A sheet begins with three lines about itself:

```md
---
title: Plot an SVG file
description: One sentence, for the first page, the search and search engines.
changed: 2026-12-08
---
```

Below them it is Markdown: headings with `##` and `###`, lists, tables, **strong** and *slanted* words, `code` and links. These are the parts that a handbook needs beside that:

| What | How it is written |
|---|---|
| A name above code | ` ```js title="circle.js" ` |
| Marked lines, and numbers | ` ```js mark="2,4-6" numbers ` |
| The same code in several languages | One block after the other, each with `tab="Python"` and the like. Whoever picks a language has it on every sheet |
| What was taken out and put in | ` ```diff `, with `-` and `+` in front of the lines |
| A note | `> [!NOTE] Its title`, and its text in the lines below, each with `>`. There are also `TIP`, `WARNING` and `CAUTION` |
| A picture | `![What it shows](pen-height.svg "What stands below it")`, from `public/pictures/` |
| A drawing | `![What it shows](drawing:order "What stands below it")`, from `content/drawings.tsx` |
| An address that is its own words | `<https://example.com>` |
| A link to another sheet | `[Sizes](../1-start/2-paper-and-coordinates.md#sizes)`, so that an editor can follow it too |

While `npm run dev` runs, load the page anew to see what you have changed in a sheet.

A mistake stops the build and names the file and the line: a link to a sheet or a heading that isn't there, a picture without words for people who don't see it, a block of code that never ends. The same goes for what isn't read here, such as HTML or a table without `|` at both ends of its rows.

## Make it yours

Nibfarer doesn't exist, and nor do its machines. In this order you never see half of one handbook and half of another:

1. **Name and address:** `content/product.ts` has the name, the web address, the mail address and the versions. Titles, the sitemap, the feed and the pictures beside shared links follow it.
2. **Sheets:** write yours into `content/handbook/3/`, and delete the ones that came with it.
3. **First page:** `content/home.ts` has its words. The drawing on it comes from `content/figure.ts`, where the numbers in the code beside it and those of the drawing are the same. For a picture of your product, put an `<img>` in the place of `<PlottedSheet>` in `app/page.tsx`, and write the caption and the code beside it anew: both tell of the drawing. `app/drawing.css` can go then, with its line in `app/globals.css`, as soon as no sheet shows a drawing and the page of a wrong address has another `picture` too (step 6).
4. **Small words:** what stands on buttons, above lists and below each sheet is in `content/words.ts`. For another language, change `language` and `locale` there as well. One that is written from right to left also takes two things in `app/layout.tsx`: `dir="rtl"` on `<html>`, which turns the pages round and leaves code and drawings as they are, and `<DirectionProvider direction="rtl">`, a component of Glowyx UI, around all that stands in `<body>`, so that the arrow keys turn too.
5. **What's new:** `components/changelog-page/changelog-page-data.tsx` has the versions, the newest first. The page, its search and the feed at `/changelog/feed.xml` write themselves from it, and the first page shows the one on top. The `id` of a version stands in its address and in the feed, so keep it when the title changes.
6. **A wrong address:** `components/not-found-page/not-found-page-data.tsx` has the words of that page. It guesses among all sheets. When you take one out or rename it, write it into `removed` there, and an old link still leads on. What most people look for, the list `popular`, is yours to choose. The build stops when one of these links leads nowhere.
7. **Logo:** `components/brand.tsx` has the one at the top, and `app/icon.svg` the sign in the browser's tab.
8. **Look:** `content/look.ts` names the settings, and `app/look.css` has their colours, corners, lines and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. The colour of the paper and the size of the headings stand at the top of `app/globals.css`. Other typefaces also go into `app/fonts.ts`, so that a browser asks for them early. A new main colour goes into two more places by hand: `colour` in `content/product.ts`, for the pictures beside shared links and the bar on a phone, and `app/icon.svg`.

## Another version

When version 4 begins, copy the folder `content/handbook/3` to `content/handbook/4` and put it first in `versions` in `content/product.ts`. The newest version has the short addresses, `/docs/start/first-plot`, and an older one has its folder in them, `/docs/3/start/first-plot`. Each of its sheets then says that it is an older one and leads to the same sheet of today. Write the version at the top of What's new as well (step 5 above). The menu of versions stays on the sheet that somebody reads, as long as the other version has one with the same chapter and name.

With one version alone, delete the folder `2` and its line in `versions`: the menu goes too.

## The search, and the plain text

The build writes the words of all sheets into `/search/3.json`, one file for each version. The page asks for it when somebody opens the search, and looks through it in their browser. It finds the beginnings of words, and still finds a word with one wrong letter. Nobody learns what people search for, neither you nor anybody else.

Each sheet is also there as plain Markdown, at `/text/3/start/first-plot.md`, for people who would rather read or copy that.

## One question waits for your server

Below each sheet stands the question whether it helped. It works as it stands, sends nothing, and says so to whoever answers it. Put your request into `sendFeedback` in `lib/feedback.ts` and delete `isPretend` there, or take `<SheetFeedback>` out of `components/title-block.tsx`.

## Before it goes live

- [ ] `url` in `content/product.ts` is your address. Until then every page tells search engines that it belongs to `nibfarer.example`, and a shared link has no picture.
- [ ] `email` there is yours.
- [ ] `isSample` there is `false`. Until then the foot of every page says that the product is invented.
- [ ] All sheets are yours, in every version, and so are the versions on the page What's new.
- [ ] The question below each sheet reaches your server, or it is gone.
- [ ] The logo and `app/icon.svg` are yours.
- [ ] The site as it comes sets no cookies and loads nothing from other servers. It keeps two things in the browser of whoever reads: day or night, and the language of the code. If you add statistics or a form that reaches your server, say so in a privacy notice.

`npm run build` writes a site that any host for Next.js can serve. If it stands below a path, such as `/handbook`, set `NEXT_PUBLIC_BASE_PATH=/handbook` both when you build it and when you start it with `npm start`.
