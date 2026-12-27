# Spindlewharf, the inside of a small wholesaler

A Next.js app with TypeScript and Tailwind CSS, made of the components of [Glowyx UI](https://glowyx-ui.com).

This template is free for non-commercial use, under the terms in `LICENSE`. Commercial use needs a paid licence: [licence and prices](https://glowyx-ui.com/docs/pricing/).

```bash
npm install
npm run dev
```

Open http://localhost:3000. It runs without a key, an account or a server: its 5,000 orders are made up in the browser by a rule, and what you change stays in the tab until you close it. The bar at the side says so on every page.

## What makes it quick

Every list is also a pile to work through. Filter the orders as you like and press **W**, or **Work through** on the first page: they come one after the other, and the next one is loaded already. **E** does the step that is due and opens the next, **J** and **K** look on, **Z** takes back one step after the other. **?** shows all keys, and the settings switch the single letters off.

## Look at every state

Press **Sample data** at the bottom of the bar at the side. The pretend server can be slow, fail, or have nothing yet, and you can be somebody who may do less. A link does the same, for a test or a colleague: `/orders?pretend=fails`, and in the same way `slow`, `nothing`, `packing` and `reader`. `/orders?pretend=` takes all of it back.

## Put your own server behind it

All that the pages ask for and change goes through the functions in **`lib/server.ts`**. Keep their names and what they give back, and put a request in place of each `ask`:

```ts
async function read<T>(answer: Response): Promise<T> {
  if (answer.status === 403) throw new NotAllowed();
  if (!answer.ok) throw new ServerError((await answer.text()) || "The server didn't answer.");
  return answer.json() as Promise<T>;
}

export const getOrder = (id: string, signal?: AbortSignal) =>
  fetch(addressOf(`/api/orders/${id}`), { signal }).then((answer) =>
    read<OrderDetail | null>(answer),
  );
```

`addressOf` stands in `content/site.ts` and puts the path in front, if the panel stands below one. A `NotAllowed` is shown as "This isn't open to you". A `ServerError` is what the server itself refuses: its message is shown, and people read that nothing was changed. Let everything else through as it is, such as a lost connection. Nobody knows then whether a change arrived, and the panel says so and asks again.

You can go function by function, since the others still answer from the sample. The bar at the side says "Sample data" until you take `SampleMenu` out of `components/shell.tsx`, so do that last.

Who is signed in comes from the sample too. With `getMe` asking your server, `lib/use-me.ts` becomes this. Leave `usePretending` in it until `SampleMenu` is gone:

```ts
"use client";

import { may, type Right } from "./rights";
import { getMe } from "./server";
import type { Person } from "./types";
import { useAnswer } from "./use-answer";

export function useMe(): Person & { may: (right: Right) => boolean } {
  const { data } = useAnswer("me", getMe);
  const me = data ?? { name: "", email: "", role: "reader" as const };
  // Nothing is hidden until the answer is there: your server refuses by itself.
  return { ...me, may: (right) => !data || may(data.role, right) };
}
```

| What | Where |
|---|---|
| What an order, a customer and a product are | `lib/types.ts` |
| States, the step that follows each, columns, filters and the first views | `lib/orders.ts`, `lib/products.ts` |
| How sales, orders and pieces are counted | `lib/figures.ts` |
| Who may see and do what | `lib/rights.ts` |
| Who is signed in | `lib/use-me.ts` |
| What is kept while the panel is open | `lib/use-answer.ts`. It asks again after 30 seconds, when somebody comes back to a page or to the window. If you know TanStack Query or SWR, take that in its place |
| Changing something, and taking it back | `lib/act.ts` |

A list of orders is asked for with what is searched, filtered and sorted, and with the page, as `lib/server.ts` gets it. The same state stands in the address, so a link shows the same list. When nothing asks the sample any more, delete `lib/sample/`, `lib/pretend.ts`, `lib/seeded-random.ts` and the two `components/sample-…` files, and follow what TypeScript says.

### A field of your own

1. Add it to `Order` in `lib/types.ts`. TypeScript then names the place in the sample that lacks it.
2. A line in `orderColumns` in `lib/orders.ts` makes it a column, to sort, to filter and to take along in the file. The list writes its value as it is. A `filter` of the kind `"choice"` has its `options` there, as `state` has. Options that only the server knows, such as the names for `customer`, come from `loadOptions` in `components/orders.tsx`.
3. To draw it otherwise, add a `case` to `cell` in `components/orders.tsx`. The page of one order is `components/order.tsx`, and what can be changed there is in `components/edit-order.tsx` and `saveOrder`.

Products work the same way, with `lib/products.ts` and `components/products.tsx`.

## Make it yours

1. **Name, address, currency, who gives the rights, and pages:** `content/site.ts`. Menus, links, titles and the pictures beside shared links follow it. `locale` there says how numbers, sums and days are written.
2. **Sign:** `components/brand.tsx`, and `app/icon.svg` for the browser's tab.
3. **Look:** `content/look.ts` names the settings, and `app/look.css` has their colours, corners and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. `colour` in `content/site.ts` and `app/icon.svg` don't follow it by themselves, and other typefaces also go into `app/fonts.ts`, which fetches them early.
4. **Keys:** `content/keys.ts` has the letters that lead to pages, and the words of the help.
5. **Words:** they stand where they are used, in `components/`, `lib/orders.ts`, `lib/products.ts` and `content/`. Another language means going through these, and giving the components of Glowyx UI their `labels`.
6. **A new page:** a line in `pages` in `content/site.ts`, a folder in `app/`, and a line in `menu` in `components/shell.tsx`.

## What the browser keeps

The look that somebody has chosen, the views they have saved and a half-filled product stay in this browser (`localStorage`), also after they have gone, and so does whether the bar at the side is folded (a cookie, `panel`). What was changed in the sample goes with the tab (`sessionStorage`).

## Before it goes live

- [ ] There is a sign-in in front of it. The template has none, and whoever knows the address sees everything.
- [ ] Your server asks for the rights itself. `lib/rights.ts` only hides what would be refused.
- [ ] Taking a change back is safe on your server too: `undoChange` refuses it once somebody has changed the same since.
- [ ] `url` in `content/site.ts` is your address.
- [ ] Nobody invented is left: Spindlewharf, its people, its customers and its numbers don't exist.

The pages ask search engines not to list them. `npm run build` writes an app that any host for Next.js can serve. If it stands below a path, such as `/office`, set `NEXT_PUBLIC_BASE_PATH=/office` for `npm run build` and for `npm start` as well. Set for the build alone, every page is a 404.
