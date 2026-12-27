import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-billing",
  category: "app-templates",
  family: "settings-billing",
  title: "Billing Settings",
  description: "The plan, the next payment to the cent, how it is paid and the last bills.",
  keywords: [
    "billing",
    "subscription",
    "payment method",
    "invoices",
    "next payment",
    "usage",
    "cancel plan",
    "tax number",
  ],
  makeItYours: [
    {
      text: "Pass what your server knows, and `actions`. Without `actions` the section says that it is a sample.",
      code: '"use client";\n\n<SettingsBilling\n  subscription={subscription}\n  payment={payment}\n  billTo={billTo}\n  usage={usage}\n  bills={bills}\n  hrefs={hrefs}\n  actions={{ replaceCard, saveBillTo, keepPlan }}\n/>',
    },
    {
      text: "`next` is the sum that will be charged, as your server has worked it out, with tax, credit and all. The line below it says what it is made of.",
      code: 'next: { amount: "128.52", date: "2026-07-15" },\ntax: "incl. 19% VAT",',
    },
    {
      text: "`status` is `trial`, `active`, `failed`, `ending` or `free`. For a payment that didn't go through, say why and until when all goes on. `hrefs.pay` leads to the page where it is paid, such as Payment Failed.",
      code: 'status: "failed",\nuntil: "2026-06-29",\nfailed: { amount: "108.00", date: "2026-06-15", reason: "The card has run out." },',
    },
    {
      text: "`replaceCard` opens the fields of your payment provider. The number of a card must never come through your own page.",
    },
    {
      text: 'For a company that pays by bank transfer, pass `payment={{ kind: "bill", days: 30 }}`. There is then no card to replace.',
    },
    {
      text: "Somebody may see the bills and not change the plan. Put `null` into `hrefs` for the pages that are closed to them, and nothing leads there.",
      code: "<SettingsBilling hrefs={{ ...hrefs, plan: null, seats: null, cancel: null }} />",
    },
    {
      text: "Somebody who may not see how it is paid gets `locked`, with the person to ask. Leave the rest out on your server too: what the page doesn't show, it still holds.",
      code: '<SettingsBilling subscription={{ ...subscription, next: null }} locked={{ reason: "Ada Berg looks after the bills." }} />',
    },
  ],
  accessibility:
    "Each panel is a region named by its title. A bar says its text and not a share in per cent: 62 of 100 GB. Each download names its bill and its day. Cancelling is a plain link with full contrast. After the address is saved the focus goes back to the button that opened it.",
  motion: "None of its own.",
} as const satisfies Item;
