# Pailwick, an online shop

A Next.js app with TypeScript and Tailwind CSS, made of the components of [Glowyx UI](https://glowyx-ui.com).

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It runs without a key, an account or a server. A stand-in plays the server: it has stock that runs out, takes orders and keeps them in the browser of whoever makes them. Nothing is sold and no money moves until you connect your own (below).

## Make it yours

Pailwick doesn't exist, and nor do its makers, its street and its goods. In this order you never see half of one shop and half of another:

1. **Name and address:** `content/pages.ts` has the name, the web address, the mail address, the phone number with its hours, the street and every page. Menus, links, titles, the site map and the pictures beside shared links follow it.
2. **How you sell:** `content/shop.ts` has the departments with the colour of their walls and the jobs in the menu, the currencies, the countries with their tax and the ways of a parcel, the days on which nothing leaves, how long people can send something back, and how much of one kind goes into an order.
3. **The goods:** `content/shelves/`, one file for each department. `lib/article.ts` says what an article needs. Its number (`id`) is what the basket and an order name, so never use one twice. With a shop system, ask it in `content/goods.ts` when the site is built, and turn what it says into the same shape.
4. **What buyers wrote:** `content/reviews.ts`. Those in there are invented, so take them out before you open. Stars and counts follow from what is left, and an article without a review shows none.
5. **The front page:** `content/home.ts` has its words and says which goods stand on which wall. The campaigns stand in `content/campaigns.tsx`, and the line above the header in `components/announcement-line/announcement-line-data.tsx`. Leave them out with `null`.
6. **All other words:** `content/words.ts`, `lists.ts`, `article-words.ts`, `till-words.ts`, `order-words.ts` and `footer.ts`. The words of a section stand beside it, in `components/<section>/<section>-data.tsx`. For another language translate these and the goods, and change `locale` in `content/shop.ts`: numbers, days, prices and the `lang` of every page follow.
7. **Look:** `content/look.ts` names the settings, and `app/look.css` has their colours, corners and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. Other typefaces also go into `app/fonts.ts`, so that a browser asks for them early. The blue enamel stands at the top of `app/globals.css`, in `colour` in `content/pages.ts` and in `app/icon.svg`.
8. **Delivery, terms and privacy:** the prices of a parcel come from `content/shop.ts`, all else about delivery from `components/delivery-returns/delivery-returns-data.tsx`. `content/legal.tsx` has the terms and the privacy notice. Both are samples for a shop that doesn't exist, and a notice above each says so. What stands in square brackets is yours to fill in. They are no legal advice, and nobody has checked whether they are enough anywhere: have a lawyer read them, and then take `notice` out of the same file.

## Pictures

The goods are drawn, and yours to use. They lie in `public/goods/`, named by the article and its colour:

| File | What it is | Shape |
|---|---|---|
| `kitchen-broom-red.svg` | The thing alone on a clear ground, cut close on all sides | That of the thing |
| `kitchen-broom-red-wall.svg` | The same before its wall, for its own page and the small pictures | 4 wide, 5 high |
| `kitchen-broom-red-near.svg` | A part of it from near | 4 wide, 5 high |
| `kitchen-broom-measures.svg` | How large it is | 4 wide, 5 high |

What stands on a board is as large beside the others as in life: that comes from `size` of each article, in centimetres. It needs pictures with a clear ground, cut close. With photographs that have a background, change `shelvesLook` in `content/shop.ts` to `"cards"`, and the lists show cards of one size. The front page is made of boards, so there it is worth the work to cut out the few things that stand on it. Which file belongs to what is said in one place, `fileOf` in `lib/goods.ts`.

## Your shop system

All that the shop asks a server stands in `lib/server.ts`, and nowhere else: prices and stock of the moment, codes, orders, looking for an order, another address for its letters, returns, and a letter when something is there again. Put a request into each function in place of the one to `pretend`, and set `isPretend` to `false`. The box for trying things out, the choice of what the bank says and all lines that say “This shop only pretends” are gone then.

Once the fields of your payment provider stand in the till (below), delete `lib/pretend.ts`, `components/pretend-card.tsx` and `components/try-out.tsx`. `npm run typecheck` names the two files that still ask for them, `components/basket.tsx` and `components/till-steps.tsx`: take those lines out.

A function that throws means that nobody answered, and the page offers to ask again. A refusal is an answer: give it back as `{ error }`, in words for the buyer.

### What your server has to check, and the browser never

Whoever sits before a browser can change what it sends. The pages work all of this out to show it. What counts is what your server says:

- **Prices.** An order names the numbers of the goods and how many, and never what they cost. Look up each price yourself. `amount` is what stood on the button: if your sum is another one, take nothing and answer with `changed`, and the buyer sees the new sum first. `lib/sums.ts` runs on a server too, so both count alike.
- **Codes.** Whether there is such a code, whether it still counts and what it takes off. The browser has no list of them. One for the goods and one for the parcel count together, and no more: `countingOf` in `lib/sums.ts` picks them, on your server too.
- **Stock.** Take the goods off the stock and place the order in one step, or two people buy the last one.
- **Tax and delivery**, by the address in the order and not by the country that was chosen in the header.
- **Once and not twice.** Each order has an `id`. It lies in the basket, so all windows of a browser send the same one. When it comes again, the first answer was lost, or somebody has pressed in two windows: give back the order that you have, and take no money again. Look for it and place the order in one step, since both can come in the same moment. When you have said in `checkOrder` that an order never came, refuse its `id` from then on.
- **The payment.** The number of a card must never come to your shop, so the fields for it belong to your payment provider. Put them in place of `<PretendCard>` in `components/till-steps.tsx`, and hand on the token that they give you as `payment`. Believe your provider when it tells your server that the money is there, and not the browser. After a question of the bank, or without an answer, the till asks `checkOrder`.
- **Whose order it is.** Number and mail address have to belong together, and the answer to a wrong pair must be the same as to a number that doesn't exist. Allow a few tries a minute.
- **A return.** Whether it was bought, whether it came back before, whether the days are over, and what is paid back. It has an `id` like an order, and the same one twice is one return. `replaces` names those that were changed after their answer was lost: if you have one of them, the new one takes its place. `refundFor` in `components/return-request/return-request-sums.ts` can work that out on your server as well.
- **All that is typed.** Names, notes and addresses come as people wrote them.

Your server also sends the letters: that an order is there, that the parcel has left, and the label for a return. The words of the pages promise them.

### What you can try without one

Below the basket and the till a box asks what shall go wrong: everything is dearer, everything is sold out, or nobody answers. It names the codes too. At the payment you choose what the bank says: yes, no, it asks first, or the answer gets lost on the way. An order to look at is `PW-20418`, of `friederike@example.com`.

## How many articles

Up to 240 goods of a wall are sent with its page (`inThePage` in `content/shop.ts`). Of a longer wall the rest is fetched once the page is there, and so is the list for the search when somebody begins to type.

We have tried it with 3,000 articles. The site was built in about a minute on our computer. The list of everything then weighs about 105 kB on the wire and that of the search 30 kB. In a browser slowed down to a quarter, as on a cheap phone, a filter or a new order took up to half a second, and so did each letter of the search. That is about as far as it goes in one piece. For more, let your server search and filter: `suggest` in `components/site-header.tsx` may ask it, and so may `lib/use-list.ts`.

The site is built from the goods, so a new article, another name or a new campaign needs a new build. A price or the stock doesn't: the pages ask the server for them. Search engines read the prices of the last build, so build again after you have changed some, best from your shop system and at least each night.

## Before it goes live

- [ ] `url` in `content/pages.ts` is your address. Until then every page tells search engines that it belongs to `pailwick.example`, and a shared link has no picture.
- [ ] The name, the street, the phone number, its hours and the mail address there are yours.
- [ ] The countries, the rates of tax, the ways of a parcel and the free days in `content/shop.ts` are right. Those that come with it are samples: ask whoever does your books.
- [ ] A price that is crossed out was really asked: in the EU it is the lowest one of the last 30 days.
- [ ] The invented reviews are gone.
- [ ] What the site promises is true: when a parcel leaves, how long people can send something back, who pays for that, and that what breaks is mended.
- [ ] `isPretend` in `lib/server.ts` is `false`, the three files that pretend are gone, and your server checks all that stands above.
- [ ] You have bought something yourself, had a payment refused, and sent something back.
- [ ] Terms and privacy notice are yours, a lawyer has read them, and the notices above them are gone. The privacy notice says what your server, your payment provider and your carrier keep.
- [ ] What the law of your countries asks of a shop besides these pages is there. In the EU that is, among other things, a button with which people withdraw from the contract (since 19 June 2026: here they do it by letter, by mail or with a return), the address of the maker and the warnings beside each article, and words on the button that orders which say that it costs money (`place` in `components/checkout-steps/checkout-steps-data.tsx`). Your lawyer knows the rest.
- [ ] The privacy notice names all that you have added. The site as it comes sets no cookies and loads nothing from other servers. A payment provider and statistics change that.

`npm run build` writes a site that any host for Next.js can serve. If it stands below a path, such as `/shop`, set `NEXT_PUBLIC_BASE_PATH=/shop` both when you build it and when you start it with `npm start`. The campaign and what is “new” are decided by the day of the build.
