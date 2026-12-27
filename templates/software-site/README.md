# Loomferry, a site for a software product

A Next.js app with TypeScript and Tailwind CSS, made of the sections and components of [Glowyx UI](https://glowyx-ui.com).

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It runs without a key, an account or a server. Only its three forms need one, and until then they send nothing (below).

## Make it yours

Loomferry doesn't exist, and nor do its customers. In this order you never see half of one site and half of another:

1. **Name and address:** `content/site.ts` has the name, the web address, the mail address and every page. Menus, links, titles, the sitemap and the pictures beside shared links follow it.
2. **Logo:** `content/brand.tsx` has the one of the header and the footer, and `app/icon.svg` the sign in the browser's tab.
3. **Look:** `content/look.ts` names the settings, and `app/look.css` has their colours, corners, shadows and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. Other typefaces also go into `app/fonts.ts`, so that a browser asks for them early. A new colour goes into two more places by hand: `colour` in `content/site.ts`, for the pictures beside shared links and the bar on a phone, and `app/icon.svg`.
4. **Features:** `content/features.ts` names them, and `content/feature-pages.tsx` holds what stands on the page of each. A new one gets its page and its place in the menu, the footer and the sitemap by itself, and TypeScript asks for its icon and its words. The tabs of the first page show those that you choose, in `components/features-tabs/features-tabs-data.tsx`.
5. **Prices:** `content/prices.ts` is the one place for sums, currency and what is in each plan. The cards, the table, the form and the questions take them from there.
6. **Phone, street and hours:** `components/contact-split/contact-split-data.tsx`.
7. **Words of a section:** the file that ends in `-data.tsx`, beside the section in `components/`. Where a page gives a section words of its own, they stand with the page in `app/`.
8. **What's new:** `components/changelog-page/changelog-page-data.tsx` has the releases, the newest first. The page, its search and the feed at `/changelog/feed.xml` write themselves from it. The `id` of a release stands in its address and in the feed, so keep it when the title changes. **A release that needs more than a line** gets a page of its own: give it a title and a sentence in `content/stories.ts`, and TypeScript asks for its words in `content/story-pages.tsx`. The three that are there show how. The form for news by mail is `components/newsletter-inline/`: take it out of `app/changelog/page.tsx` if you send none, and its link out of `follow`.
9. **Terms and privacy:** `components/legal-page/legal-page-data.tsx` and `content/privacy.tsx`. Both are samples for a company that doesn't exist, and a notice above each says so. They show how such a text can be built. They are no legal advice, and nobody has checked whether they are enough anywhere. Put your own in their place, have a lawyer read them, and then empty `notices`, which stands in the first of the two files.
10. **A wrong address:** `components/not-found-page/not-found-page-data.tsx` has the words of that page and the pages that it names. If you take a page down, write it into `removed` there, and an old link still leads on.
11. **Customers:** the names in `components/logos-row/logos-row-data.tsx` are invented, and the quotes in `components/testimonials-grid/testimonials-grid-data.tsx` are samples. The page says so with the word Sample until no `sample: true` is left in both files. Put in customers who agreed to stand there and what they have said, or take both sections out of `app/page.tsx`.

**Another language:** put it into `lang` on `<html>` in `app/layout.tsx`, and into `locale` in `content/prices.ts` and in the `-data.tsx` files that have one. One that is written from right to left also takes two things in that layout: `dir="rtl"` on `<html>`, which turns the pages round, and `<DirectionProvider direction="rtl">`, a component of Glowyx UI, around all that stands in `<body>`, so that the arrow keys turn too.

## Pictures of your product

The eight screens of Loomferry lie in `public/product/`, and `content/pictures.ts` says what each shows, for people who don't see it. Put yours in their place, under the same names and in the same sizes, and write their sentences anew:

| File | Size | Where it is seen |
|---|---|---|
| `board-light.webp`, `board-dark.webp` | 1344 by 1008 | On a wide page, by day and by night |
| `board-detail-light.webp`, `board-detail-dark.webp` | 1080 by 810 | On a phone, and in the three rows of the first page. A part of the screen, 360 pixels wide, that can be read there |
| `board-wide-light.webp`, `board-wide-dark.webp` | 1960 by 1120 | In the frame at the top of the first page |

Other sizes and other endings stand in `components/product-picture.tsx`. With one picture for day and night, take `<img src="/board.png" width="1600" height="1200" alt="…" />` instead of `<ProductPicture name="board" />`: every place takes any element.

## Three forms wait for your server

All of them work as they stand, send nothing, and say so to whoever tries them. No address and no message is kept anywhere.

- **Start a plan:** `startPlan` in `lib/start.ts` gets the address, the plan, and monthly or yearly. It says what to answer. Delete `isPretend` there once your server answers.
- **Contact:** `components/contact-split/contact-split-form.tsx`, the function `send` at its top. Take `sentDetails` out below it.
- **News by mail:** `subscribe` in `components/newsletter-inline/newsletter-inline-sample.ts`. Take `sample` out of the words in `newsletter-inline-data.tsx`, and TypeScript shows you the place that says it.

Where a browser runs no scripts, your mail address stands in the place of each.

## Before it goes live

- [ ] `url` in `content/site.ts` is your address. Until then every page tells search engines that it belongs to `loomferry.example`, and a shared link has no picture.
- [ ] `email` there, and the phone number, the street and the hours of the contact page, are yours.
- [ ] What the site promises is true: `reply` in `content/site.ts` says how soon you answer and `keptFor` when you delete what people had, `content/prices.ts` what is in each plan, and `components/questions-accordion/questions-accordion-data.tsx` how people leave.
- [ ] The releases on the page What's new are yours, and so are the stories in `content/stories.ts`.
- [ ] All three forms reach your server.
- [ ] The logo and `app/icon.svg` are yours.
- [ ] Nobody invented is left among the customers. Search for `sample` in the project, in small and large letters: it finds the quotes, the forms, the logos and the drawn portraits.
- [ ] Your own terms and your own privacy notice are there, a lawyer has read them, and the notice above them is gone.
- [ ] The privacy notice names all that you have added. The site as it comes sets no cookies, keeps nothing in the browser and loads nothing from other servers. Statistics, a switch for day and night, a map, a film from elsewhere, a form that reaches your server or a payment change that.

`npm run build` writes a site that any host for Next.js can serve. If it stands below a path, such as `/shop`, set `NEXT_PUBLIC_BASE_PATH=/shop` both when you build it and when you start it with `npm start`.
