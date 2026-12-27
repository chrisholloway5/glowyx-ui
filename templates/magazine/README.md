# Varrowby, a site for a magazine

For papers, magazines and blogs with more than one writer. A Next.js app with TypeScript and Tailwind CSS, made of the components of [Glowyx UI](https://glowyx-ui.com).

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It runs without a key, an account or a server. Letters by mail need a server, and until then every form says that nothing is sent (below).

## An article is a file

Put a Markdown file into `content/articles/`. Its name becomes its address, so `two-new-planks.md` stands at `/read/two-new-planks`:

```markdown
---
title: Two new planks
summary: Larch, a steam box made of drainpipe, and four minutes to bend each plank before it is stiff again.
by: ines, marta
topic: boats
published: 2026-04-09
picture: planks.svg
alt: Two boards in a row of old ones, bent round the side of a boat.
---

The boat from the barn has twenty-two planks, and twenty of them were sound.[^oak]

## How to tell that a plank has gone

[^oak]: All of oak, but for two.
```

The front page, the subject, the page of each writer, the archive, the search, the feeds and the sitemap follow it. Nothing else has to be changed. If something is wrong, the build stops and says in which line of which file.

| In its head | What it does |
|---|---|
| `title`, `summary`, `by`, `topic`, `published` | Have to be there. The summary has 41 to 169 letters. `by` and `topic` take one word or several, with commas between them |
| `place` | Where it stands on the front page: `cover`, `lead`, `beside` or `opinion`. The newest with that word gets the place, so you never have to take the word out of an old one |
| `updated` | The day on which you changed something that readers should know of |
| `picture`, `alt`, `caption`, `credit` | A file in `public/pictures/`, what it shows, the line below it, and whose it is |
| `series`, `part` | The name of a series, the same in each of its articles, and which part this is |

One with a day in the future waits: a build on that day, or later, brings it out. What the text itself can do, from notes in the margin to corrections, stands at the top of `lib/markdown.ts`.

News of a line or three goes into `content/briefs.md`, each with its moment. The page “Who makes it” takes its text from `content/about.md`.

## Make it yours

Varrowby doesn't exist, and nor do its people. In this order you never see half of one paper and half of another:

1. **Name and address:** `content/paper.ts` has the name, the web address, the language, the time zone, the quotation marks and who answers for it. Titles, dates, feeds, mails and the sitemap follow.
2. **The name on the front page:** it stands in the water, and `level` in the same file says how high. Another name is wider or narrower: change `WIDE` in `components/lettering.tsx` until yours fills the page.
3. **Subjects:** `content/topics.ts`. The menu has them in this order. Each can say with which three articles somebody should begin, and why.
4. **Who writes:** `content/writers.ts`. Put portraits into `public/pictures/` and name them as `tool`. A wide picture for the top of their page goes into `band`, and without one the portrait stands beside the name.
5. **Articles:** delete those in `content/articles/` once you have some of your own, and with them their names in `content/topics.ts` and `content/newsletters.ts`. The build says which are left.
6. **Letters:** `content/newsletters.ts` has the letters to choose from, and the day of the next one. Those that went out are files in `content/letters/`, and their number is their name.
7. **All other words:** `content/words.ts`, `content/letter-words.ts` and `content/mail-words.ts`. The parts from Glowyx UI have theirs beside them, in `components/<part>/<part>-data.tsx`, or `<part>-words.ts`. For another language, change `locale` in `content/paper.ts` first: the dates and the `lang` of every page follow.
8. **Look:** the sky and the water are two colours at the top of `app/globals.css`. All other settings stand in `content/look.ts`, and `app/look.css` has their colours, corners and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. Other typefaces also go into `app/fonts.ts`. A new colour goes into three more places by hand: `colour` in `content/paper.ts`, `app/icon.svg`, and the top of `components/mails.tsx`, as mails can't read the colours of a page.
9. **Privacy:** `content/privacy.tsx` is a sample for a paper that doesn't exist, and a notice above it says so. It is no legal advice, and nobody has checked whether it is enough anywhere. Put your own in its place, and have a lawyer read it.
10. **No sample any more:** write `isSample = false` in `content/paper.ts`. Until then the front page stands on 9 June 2026, and the foot of each page says that all this is made up.

## Pictures

The drawings in `public/pictures/` are yours to use. They are 3000 by 800, wider than any place that they stand in: a card shows the middle, 1200 wide, and the top of an article all of it. Photos do as well, as JPG, PNG, WebP or AVIF. Make them wide too, or say with a smaller one what matters in its middle. The page takes their size from the file and keeps the place free, but it doesn't make them smaller, so save them at 2000 across and below 300 kB.

`masthead.png` and `masthead-night.png` are the name at the top of the mails, 1200 by 336. Draw your own, or write `masthead: null` in `content/paper.ts`, and the name stands there in letters.

## Letters wait for your server

People choose letters, get a mail, and press a button in it. Until then nothing may be sent to them. All of that can be tried as it stands, but nothing leaves the browser. In `lib/server.ts` stand five functions, `subscribe`, `readerOf`, `confirm`, `forget` and `save`. Put a request to your server into each, and then set `isPretend` to `false`: the notices that nothing was sent go with it.

- **The mail to confirm** is `confirmMail()` in `lib/mails.tsx`. It gives your server the HTML and the same as plain text. Send both.
- **A letter** is a file in `content/letters/`. The build makes a page of it, and also `/mails/letter-41.html` and `/mails/letter-41.txt`, for whatever sends your letters.
- The links in a mail that know who has it end in `#SIGN`. Your server puts the sign of each reader in its place: something long that nobody can guess. For the mail to confirm it should work for two days, and once.
- The sign stands behind `#`, so it is in no log of a server. Many mail programs open every link by themselves, and so only the button on the page confirms, and never the visit.
- Answer the same for an address that you know already. Else the form tells everybody who reads your letters.
- When your server can't answer, let the function throw. The page says so then, and offers to try again.
- `confirm()` answers with the lasting sign of whoever has pressed, the one that the foot of their letters has. With it the page leads them on to their choice.
- `countSince()` in the same file may tell a reader who has left the front page open how many pieces have come out since. As it is it says none, and nothing is shown.

Whoever types `slow@example.com` waits for five seconds, and `offline@example.com` gets no answer, so that you can see both.

## Before it goes live

- [ ] `url` in `content/paper.ts` is your address. Until then every page tells search engines that it belongs to `varrowby.example`, and a shared link has no picture.
- [ ] `isSample` there is `false`, and the name, the mail address and whoever answers for it are yours. Many countries ask a paper for a name and an address.
- [ ] No article, brief, letter or writer of Varrowby is left, and no picture that belongs to them.
- [ ] Letters reach your server, `isPretend` is `false`, and you have had the mail to confirm in a mailbox of your own. Look at it in the programs that your readers use.
- [ ] What `content/about.md` promises is true: how you work, and what you do with a mistake.
- [ ] Your own privacy notice is there, a lawyer has read it, and the notice above it is gone.
- [ ] It names all that you have added. The site as it comes sets no cookies, counts nobody and loads nothing from other servers. Statistics, comments or advertisements change that.

`npm run build` writes a site that any host for Next.js can serve, and with `output: "export"` in `next.config.ts` it is a folder of files that needs no server at all. If it stands below a path, such as `/paper`, set `NEXT_PUBLIC_BASE_PATH=/paper` both when you build it and when you start it with `npm start`.

An article comes out with a build. Let your host build the site when a file changes, and once early each morning, so that the day above the name is right and what waited for today appears.
