# Wickersloe, a site for a restaurant

A Next.js app with TypeScript and Tailwind CSS, made of the components of [Glowyx UI](https://glowyx-ui.com).

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It runs without a key, an account or a server. Bookings and orders need one, and until then they stay in the browser of whoever makes them (below).

## Make it yours

Wickersloe doesn't exist, and nor do its street, its town and its suppliers. In this order you never see half of one house and half of another:

1. **Name and address:** `content/site.ts` has the name, the web address, the mail address, the phone number, the street and every page. Menus, links, titles, the sitemap and the pictures beside shared links follow it.
2. **Hours and holidays:** `content/house.ts`, at the top. They decide what can be booked and ordered, and search engines read them too. A holiday that comes each year goes into `everyYear`, and one that moves into `once`.
3. **Tables:** the same file says how many tables have how many chairs, how long a table is taken, and how far ahead people can book.
4. **The card:** below that, each dish with its price, what is in it of the fourteen allergens, and whether it goes home. A dish with `home` can be ordered, with the sizes and extras that you name there. Write `contains: []` only where the kitchen has said that none of them are in it.
5. **What goes home:** `kitchen` in the same file has the minutes for cooking and driving, the price of a delivery, where you drive, how many of one dish an order can have, and the tips to choose from.
6. **Evenings:** `content/evenings.ts`. Each has a rule, such as the last Thursday of a month, and the pages show its next dates by themselves. One with `wholeHouse` takes every table, so nobody can book the card for then. With none in the list, the first page leaves them out, and their own page says that nothing is planned.
7. **Where things come from:** `content/larder.ts`.
8. **All other words:** `content/words.ts`, page by page. For a site in another language, change `locale` in `money` in `content/house.ts` first: the days, the dates, the prices and the `lang` of every page follow. Then translate the files in `content/` and the two that points 11 and 12 name. The components bring words of their own, such as “Open now” and “Remove”. They are English until you give them yours, as `labels` where they stand in `components/`.
9. **Look:** `content/look.ts` names the settings, and `app/look.css` has their colours, corners and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. Other typefaces also go into `app/fonts.ts`, so that a browser asks for them early. A new colour goes into two more places by hand: `colour` in `content/site.ts`, for the pictures beside shared links and the bar on a phone, and `app/icon.svg`. The lamp is drawn in `components/lamp.tsx`.
10. **Night first:** the site begins by lamplight, and the lamp is the switch. Take `defaultMode` out of `app/layout.tsx`, and the visitor's device decides how it begins.
11. **Terms and privacy:** `components/legal-page/legal-page-data.tsx` and `content/privacy.tsx`. Both are samples for a house that doesn't exist, and a notice above each says so. They show how such a text can be built. They are no legal advice, and nobody has checked whether they are enough anywhere. Put your own in their place, have a lawyer read them, and then empty `notices`, which stands in the first of the two files.
12. **A wrong address:** `components/not-found-page/not-found-page-data.tsx` has the words of that page and the pages that it names.

## Pictures

Three pictures lie in `public/pictures/`, each by night and by day, and each once more upright for phones. They are drawn, and yours to use. Put photos of your own in their place, under the same names and in the same sizes, and say in `content/pictures.ts` what they show:

| File | Size | On a phone | Where it is seen |
|---|---|---|---|
| `table-dark.webp`, `table-light.webp` | 1920 by 1080 | 780 by 1170 | Behind the first words, which are light by night and dark by day. Its upper half has to be calm, and dark in the one and bright in the other, or they can't be read |
| `laid-dark.webp`, `laid-light.webp` | 1600 by 800 | 780 by 975 | On the first page, above the way to a table |
| `house-dark.webp`, `house-light.webp` | 1600 by 1000 | 780 by 975 | On the page of the way |

Those for phones are called `table-phone-dark.webp` and so on. Other sizes go into `content/pictures.ts` as well.

## Bookings and orders wait for your server

Both work as they stand: tables run out, a booking can be moved and given back by its link, and an order adds up. But nobody hears of them, and every page that asks for something says so. In `lib/server.ts` stand six functions, `findTables`, `bookTable`, `findBooking`, `cancelBooking`, `placeOrder` and `findOrder`. Put a request to your server into each, and then delete `isPretend`.

- On your server, work out tables and prices once more: `openTimes` and `freeTimes` in `lib/tables.ts` and `sumsOf` in `lib/orders.ts` run there too. What a browser sends can be changed by whoever sends it.
- Whoever has the code of a booking or an order sees it, name and note included. Make codes that nobody can guess, as `newCode` does, and answer only a few wrong ones a minute.
- Each booking and each order has an `id`. When no answer came and somebody presses again, it is the same: look for it first, and give back what you have. After a reload and in another tab it is a new one, so the `id` alone doesn't keep an order from being cooked twice. Look also for one of the same guest from the last minutes, and ask before you take another.
- When your server can't answer, let the function throw. The page says so then, and offers to try again. `null` means that there is no such booking.
- The other guests who take tables in the sample are made up in the same file, in `others`. Take them out with the rest.
- Once `isPretend` is gone, the form of a booking says that its link comes by mail. Your server has to send that.
- An order is paid at the door. To take money before, `components/order-checkout.tsx` has the button for it. Hand the `id` of the order on to your payment provider then, as the key of the payment.

Whoever types `slow@example.com` as a mail address waits for five seconds, and `offline@example.com` gets no answer. With `lost@example.com` a booking or an order arrives, and only the answer gets lost: press again, and it is still one.

## Before it goes live

- [ ] `url` in `content/site.ts` is your address. Until then every page tells search engines that it belongs to `wickersloe.example`, and a shared link has no picture.
- [ ] The name, the street, the phone number and the mail address there are yours, and so are the ways to come in `content/words.ts`.
- [ ] The hours, the holidays, the prices and the tables in `content/house.ts` are right.
- [ ] The kitchen has read what the card says about allergens, dish by dish.
- [ ] What the site promises is true: how soon you answer, how long a table is held, what a delivery costs and where the tip goes.
- [ ] Bookings and orders reach your server, and `isPretend` is gone.
- [ ] The line at the foot of each page that calls the house a sample is gone: `closing` in `content/words.ts`.
- [ ] Your own terms and your own privacy notice are there, a lawyer has read them, and the notice above them is gone. The privacy notice says what your server keeps of a booking and an order, and for how long.
- [ ] The privacy notice names all that you have added. The site as it comes sets no cookies and loads nothing from other servers. Statistics, a map in the page or a payment change that.

`npm run build` writes a site that any host for Next.js can serve. If it stands below a path, such as `/supper`, set `NEXT_PUBLIC_BASE_PATH=/supper` both when you build it and when you start it with `npm start`. The dates of the evenings are worked out when it is built, and again in the browser of whoever reads them. Build it anew now and then, so that search engines find the next ones too.
