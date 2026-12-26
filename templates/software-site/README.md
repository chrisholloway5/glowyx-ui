# Loomferry, a site for a software product

A Next.js app with TypeScript and Tailwind CSS, made of the sections and components of [Glowyx UI](https://glowyx-ui.com).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It needs no key, no account and no server.

## Make it yours

Loomferry doesn't exist, and nor do its customers. In this order you never see half of one site and half of another:

1. **Name and address:** `content/site.ts` has the name, the web address, the mail address and every page. Menus, links, titles, the sitemap and the pictures beside shared links follow it.
2. **Look:** `app/look.css` has the colours, corners, shadows and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. `app/icon.svg` is the sign in the browser's tab.
3. **Features:** `content/features.ts` names them, and `content/feature-pages.tsx` holds what stands on the page of each. A new one gets its page and its place in the sitemap by itself.
4. **Prices:** `content/prices.ts` is the one place for sums, currency and what is in each plan.
5. **Words of a section:** the file that ends in `-data.tsx`, beside the section in `components/`.
6. **Quotes:** `components/testimonials-grid/testimonials-grid-data.tsx` holds samples that say so. Put in what real customers have said and allowed you to print, or take the section out of `app/page.tsx`.

The drawn screens are components of Glowyx UI. Put pictures of your product in their place: `<img src="/board.png" width="1600" height="1200" alt="…" />`.

## Two forms wait for your server

Both work as they stand, send nothing, and say so to whoever tries them.

- **Start a plan:** `lib/start.ts` gets the address, the plan, and monthly or yearly. It says what to answer.
- **Contact:** `components/contact-split/contact-split-form.tsx`, the function `send` at its top.

## Before it goes live

- Take the words "sample" out: search for `isPretend`, `sentDetails` and `sample` in the project.
- Add your terms and your privacy notice, and link them in `legal` in the data of the footer.
- `npm run build` writes a site that any host for Next.js can serve. If it stands below a path, such as `/shop`, set `NEXT_PUBLIC_BASE_PATH=/shop` when you build it.
