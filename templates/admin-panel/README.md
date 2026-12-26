# Spindlewharf, the inside of a small wholesaler

A Next.js app with TypeScript and Tailwind CSS, made of the components of [Glowyx UI](https://glowyx-ui.com).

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
export const getOrder = (id: string, signal?: AbortSignal) =>
  fetch(addressOf(`/api/orders/${id}`), { signal }).then((answer) => read<OrderDetail>(answer));
```

`read` is yours: it gives back the JSON, or throws. The pages show the message of what is thrown, and a `NotAllowed` as "This isn't open to you". You can go function by function, since the others still answer from the sample.

| What | Where |
|---|---|
| What an order, a customer and a product are | `lib/types.ts` |
| States, the step that follows each, columns, filters and the first views | `lib/orders.ts`, `lib/products.ts` |
| How sales, orders and pieces are counted | `lib/figures.ts` |
| Who may see and do what | `lib/rights.ts` |
| Who is signed in | `lib/use-me.ts`, which should then take `getMe` |
| What is kept while the panel is open | `lib/use-answer.ts`. If you know TanStack Query or SWR, take that in its place |
| Changing something, and taking it back | `lib/act.ts` |

A list of orders is asked for with what is searched, filtered and sorted, and with the page, as `lib/server.ts` gets it. The same state stands in the address, so a link shows the same list. When nothing asks the sample any more, delete `lib/sample/`, `lib/pretend.ts`, `lib/seeded-random.ts` and the two `components/sample-…` files, and follow what TypeScript says.

## Make it yours

1. **Name, address, currency and pages:** `content/site.ts`. Menus, links, titles and the pictures beside shared links follow it. `locale` there says how numbers, sums and days are written.
2. **Sign:** `components/brand.tsx`, and `app/icon.svg` for the browser's tab.
3. **Look:** `content/look.ts` names the settings, and `app/look.css` has their colours, corners and typefaces. The [theme maker](https://glowyx-ui.com/theme/) of Glowyx UI writes a new one for you. `colour` in `content/site.ts` and `app/icon.svg` don't follow it by themselves.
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

The pages ask search engines not to list them. `npm run build` writes an app that any host for Next.js can serve. If it stands below a path, such as `/office`, set `NEXT_PUBLIC_BASE_PATH=/office` when you build it.
