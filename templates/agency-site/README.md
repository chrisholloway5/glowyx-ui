# Winder & Newel, a site for an office that sells projects

A Next.js app with TypeScript and Tailwind CSS, made of the sections and components of [Glowyx UI](https://glowyx-ui.com). It is for studios and offices that show what they have done, say what they can do, and look for people: design, architecture, advice, law.

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It needs no key, no account and no server. Only its two forms need one, and until then they say that nobody reads them (below).

## Projects, services, people and jobs are files

Each is a file in a folder of `content/`, and its name is its address: `content/projects/water-tower.md` is `/work/water-tower`. Copy one, change it, and it has its page, its place in the lists and in the sitemap. Delete it, and it is gone from all of them. With an empty folder the site goes without that page.

At the top of a file stand its facts between two lines of `---`, and below them its text:

```md
---
title: 71 steps around a water tower
finished: 2025-04-25
kind: Towns and coasts
results:
- 0 | bricks cut | The mortar was gone in 212 joints.
---
The first paragraph.

## What we did

The second one, with a [link](/services/repairs).
```

- If a fact is missing, or has a slip in its name, the build stops and names the file and the line.
- A text has paragraphs, headings with `##`, lists with `-`, **strong** and *slanted* words, and links. A quotation begins with `>`, and its last line says who said it: `> -- Name | What they do`. Anything else, such as a table, HTML or a link to a page that isn't there, stops the build too. For a sign itself, such as a star, write `\` before it. The facts at the top are plain words, without any of this.
- A file whose name begins with `_` is a draft, and nobody sees it.

| Folder | What decides where it stands | What else it can do |
|---|---|---|
| `projects/` | `finished`, the last one first. Those with `home: yes` are on the first page | `steps`, `rise` and `going` draw its stair (below). `kind` is one of `content/kinds.ts`. Without `customer` nobody is named |
| `services/` | `order` | `price` is a sum, with `from: yes` for the least, or `priceText` has words. `shown` names projects, and `ask` a person. `maker: yes` puts the drawing board on its page |
| `people/` | `order` | `leads: yes` gives somebody a large picture. For everybody else, one line of text is best. `cut` is a picture without a background, to stand on the stairs of the page |
| `jobs/` | `posted`, the newest first | `closes` is the last day to apply: after midnight at your office the form is gone, and the page says so and names the other jobs. `closed: yes` closes it at once. `readers` are those who read what comes |

## Make it yours

Winder & Newel doesn't exist, and nor do its town, its stairs, its people and its customers. In this order you never see half of one office and half of another:

1. **Name and address:** `content/office.ts` has the name, the web address, the mail, the phone, the street, the hours and your clock. The header, the foot, the imprint and what search engines are told follow it.
2. **Pages:** `content/site.ts` has the title and the description of each, and the words in the menu. The first line on each page is in `content/home.ts` and `content/heads.ts`: a `|` begins a new step. A word that is wider than a phone breaks in two. Browsers put a hyphen there if they know the word in your `language` (5). For any other word, say where it may break with a soft hyphen: `\u00ad` in a `.ts` file, the sign itself in a `.md` file.
3. **The four folders** above.
4. **What stands in the sections:** each folder in `components/` that belongs to a section has a file that ends in `-data.tsx`, with its words. Begin with `numbers-split` (your figures), `logos-marquee` (your customers), `cta-light` (what you invite people to), `steps-timeline` and `questions-split`. In `job-page` stands what all jobs share: what you offer, how it goes on, and the two questions.
5. **Small words:** `content/words.ts`, and `content/forms.ts` for those around the two forms. For a site in another language, change `language` and `locale` there first. The words inside the sections are `labels` in their `-data.tsx`.
6. **Look:** `content/look.ts` names the settings, and `app/look.css` has their corners and typefaces. The three grounds of the pages, lime, ink and paper, stand at the top of `app/globals.css`. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new look for you. Other typefaces also go into `app/fonts.ts`, so that a browser asks for them early. A new colour goes into two more places by hand: `colour` in `content/office.ts`, for the pictures beside shared links and the bar on a phone, and `app/icon.svg`. The mark is in `components/brand.tsx`.
7. **Imprint and privacy:** `content/imprint.tsx` and `content/privacy.tsx`. What only you can know stands there in square brackets, and a notice above each says so. Both are samples and no legal advice, and nobody has checked whether they are enough anywhere. Have a lawyer read yours, and then empty `notices`.
8. **A wrong address:** `components/not-found-page/not-found-page-data.tsx`. If you take a page down, write it into `removed` there, and an old link still leads on.

## If you don't build stairs

The pages go down steps because this office builds them, but most of it is only a way to part a page, and works for any trade. Three things know what a stair is, and are easy to leave out:

- The drawing at the end of a project and the one of all projects on the first page: `<OwnStair>` in `app/work/[project]/page.tsx` and `<AllStairs>` in `app/page.tsx`. Then take `steps`, `rise`, `going` and `landing` out of `lib/projects.ts` too, and the build tells you which files still have them.
- The drawing board: take `maker` out of the services.
- The line at the foot that counts the steps: `components/site-end.tsx`.

A `<Flight>` between two parts of a page is an ornament. Without one, the parts meet in a straight line.

## Pictures

All of them lie in `public/pictures/`. They are drawn, and yours to use. Put your own there, and name the file and what it shows in the file of the project or the person: `picture: boat.webp | A red boat on dry sand`. Its size is read from the file, so nothing jumps while it loads.

- WebP, JPEG or PNG, and 1680 pixels wide are enough. For phones, put smaller ones beside it, 960 and 480 pixels wide, as `boat-960.webp` and `boat-480.webp`. They are found by themselves.
- A picture of somebody cut out is 2.5 pixels to the centimetre, so 425 pixels for 1.70 m. If you have none, leave `cut` away. Those who stand on the steps between two parts are named in the pages themselves: take them out of `who` in each `<Flight>` in `app/`.
- Our people are shown from head to foot. For portraits, take the class out of `components/face.tsx`.

## The two forms wait for your server

Bookings and applications work as they stand, in the browser of whoever tries them, and say that nobody hears of it. Write the address of your server into `server` in `content/office.ts`, and they go there. `lib/server.ts` says what your server is asked and what it may answer.

- Check everything there once more: the times, the last day of a job, how large a file is and what it really is. Whoever sends something need not have used this page.
- When no answer comes, the page says that nobody knows, and offers to send it again under the same `id`. Answer an `id` that you know as you did the first time.

Six addresses show what can happen: `slow@example.com`, `offline@example.com`, `never@example.com`, `refused@example.com`, `taken@example.com` for a booking, and `gone@example.com` for an application.

## Before it goes live

- [ ] `url` in `content/office.ts` is your address. Until then every page tells search engines that it belongs to `winder-newel.example`, and a shared link has no picture.
- [ ] The name, the street, the phone, the mail and the way without steps in that file are true.
- [ ] `isSample` there is `false`. Until then the foot of every page says that all of it is invented, and jobs are kept from search engines.
- [ ] `server` there is your server, and a booking and an application have arrived.
- [ ] The projects, their figures and their customers are yours, and whoever is named or quoted has agreed. No sentence is left that only tells you what to ask for.
- [ ] The figures in `numbers-split`, the weeks in `steps-timeline` and the prices in `questions-split` are true, and fit those of your services.
- [ ] What the jobs promise is true: the pay, the days, and how soon somebody hears from you.
- [ ] Nothing is left in `public/pictures/` that you don't show.
- [ ] `app/icon.svg` and `components/brand.tsx` have your mark.
- [ ] No square brackets are left in the imprint and the privacy notice, a lawyer has read both, and the notices above them are gone. The site as it comes sets no cookies and loads nothing from other servers. Statistics, a map in the page or a calendar from elsewhere change that.

`npm run build` writes a site that any host for Next.js can serve. If it stands below a path, such as `/office`, set `NEXT_PUBLIC_BASE_PATH=/office` both when you build it and when you start it with `npm start`. For a site of files alone, add `output: "export"` to `next.config.ts`. Its `headers` don't go along then: give the three to your host, or another site can show yours in a frame. A job closes by itself in every browser, but its page and the lists are written when the site is built: build it anew after a last day, so that search engines see it too.
