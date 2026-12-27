import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "food-checkout",
  category: "shop-templates",
  family: "food",
  title: "Food Checkout",
  description: "Where, when, a tip and how to pay, with a reason for every fee before ordering.",
  keywords: [
    "takeaway checkout",
    "food delivery",
    "restaurant order",
    "delivery time",
    "tip",
    "pay on delivery",
    "collect in store",
    "delivery address",
  ],
  makeItYours: [
    {
      text: "The section orders nothing by itself. Pass `onOrder` from a file that begins with “use client”, and delete `food-checkout-sample.ts`. What it throws counts as no answer: the page then asks again with the same `id`, so let your server cook each `id` once. Until the answer is there the browser asks before the page is left. Whoever leaves all the same and comes back has the same `id` for the same order for an hour. It is kept in the browser until the tab is closed, under a name that begins with `keepAs`, and nothing of the order or the guest is kept with it. Another tab has an `id` of its own, and so has an order with one dish more: let your server look for a similar order of the last minutes, and ask before it takes a second one.",
      code: '<FoodCheckout\n  lines={lines}\n  onOrder={async (order, { signal }) => {\n    const reply = await fetch("/api/orders", {\n      method: "POST",\n      headers: { "content-type": "application/json", "idempotency-key": order.id },\n      body: JSON.stringify(order),\n      signal,\n    });\n    if (reply.status === 402) return { ok: false, declined: true };\n    if (reply.status === 409) return { ok: false, gone: (await reply.json()).gone };\n    if (!reply.ok) throw new Error("Nobody knows whether the kitchen has it");\n    const { number } = await reply.json();\n    return { ok: true, number, href: "/orders/" + number };\n  }}\n/>',
    },
    {
      text: "Work every sum out again on your server, as a browser can send any. `total` is what stood on the button: if yours is another, take no order, answer with a `message`, and give the section the new `lines` and `fees` with another `key`. So nobody pays a sum that they haven't seen.",
    },
    {
      text: "`lines` are the dishes from your menu, `usual` what you know of the guest, and `places` where they had it brought before. With all of it set, the same again takes one press. For a first order pass `null` and `[]`.",
      code: "<FoodCheckout lines={lines} usual={null} places={[]} />",
    },
    {
      text: "Each fee in `fees` needs a `reason`, which stands below its name. `freeFrom` lets it go from a sum on, and `way` keeps it to food that is brought or collected. Name every fee on your menu too, so that the sum here is the one that people have seen there.",
      code: '{\n  id: "night",\n  name: "After ten at night",\n  amount: "1.50",\n  reason: "It goes to whoever cooks and rides so late.",\n}',
    },
    {
      text: "`tips` are per cent of the dishes, without the fees. No tip is chosen beforehand, and there is no prop for it: a sum that somebody has to take off is what guests complain of most. Change `tipWhere` if not all of it goes to the rider.",
    },
    {
      text: "The sample stands still at a Friday evening. Put `at = null` into the data file, and it goes by the clock and by `hours`. `minutes` in `delivery` and `collection` is how long it takes just now; an answer with `minutes` moves it.",
      code: "export const at: string | null = null;",
    },
    {
      text: "If a dish has run out, answer with `gone` and what you would cook in its place. The page names both, and keeps the address, the time and the note. A dish that is in the order already is added to its line.",
      code: 'return {\n  ok: false,\n  gone: [{ line: "oranges", instead: { id: "almond-cake", name: "Almond cake", price: "5.80" } }],\n};',
    },
    {
      text: "Until you pass `onOrder`, one of these words in the note for the rider shows what may happen: `sold out`, `refused`, `busy` and `offline`.",
    },
  ],
  accessibility:
    "A region named by its title, and in it one for each part of the order. On a phone a part is a button that says what is set and opens a sheet with the same fields. The tips are one group of radio buttons, each with its share and its sum in the name. The last button says the sum; while something is missing it says what, and a press leads there. A dish that has run out is told above the parts, where the focus goes. A new time is read out only when it is more than five minutes off the last one.",
  motion: "Only a sheet that opens and a busy button move.",
} as const satisfies Item;
