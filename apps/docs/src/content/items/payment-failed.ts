import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "payment-failed",
  title: "Payment Failed",
  description: "Why a bill wasn't paid, until when all goes on, and the shortest way to pay it.",
  category: "app-templates",
  family: "settings-billing",
  stage: true,
  keywords: [
    "payment failed",
    "card declined",
    "dunning",
    "past due",
    "retry payment",
    "update card",
    "grace period",
    "billing banner",
  ],
  makeItYours: [
    {
      text: "Pass the bill, the day it is where your customer lives, and `actions`. Without `actions` the section says that it is a sample.",
      code: '"use client";\n\n<PaymentFailed\n  bill={bill}\n  today="2026-06-18"\n  actions={{ pay, check, sendLink }}\n  cardFields={<YourProvidersFields />}\n/>',
    },
    {
      text: "Your server takes one payment for each bill: give your provider the bill's `number` as the key of the request. The button waits for its answer, but a second window doesn't know of the first. A promise that is rejected counts as no answer, and the button then asks `check` instead of paying again.",
      code: 'async function pay(how: "same" | "another") {\n  const answer = await payBill(bill.number, how);\n  if (answer.wasPaid) return { status: "paid", before: true };\n  if (answer.refused) return { error: answer.reason, notCharged: true };\n}',
    },
    {
      text: "The link in a mail works for whoever holds it. Leave `account` out there, and send the page nothing but the bill. For a link that has run out pass `bill={null}`. Inside the app, `account` brings the name, the bill as a file and the way back.",
      code: '<PaymentFailed\n  bill={bill}\n  account={{\n    name: "Harbour Studio",\n    billHref: "/bills/TOL-0014.pdf",\n    home: { label: "Back to Billing", href: "/settings/billing" },\n  }}\n/>',
    },
    {
      text: "`status` is `open`, `checking`, `stopped` or `paid`. While a payment is under way say `checking`, or somebody who loads the page again could pay twice.",
    },
    {
      text: "The bar for the whole app has a file of its own. It is back a day after it was closed. For those who can't pay, name who can, and leave the sum out.",
      code: '<PaymentFailedBar bill={bill} today={today} href="/settings/billing/pay" />\n<PaymentFailedBar bill={{ status, number, until }} today={today} keeper="Ada Berg" />',
    },
  ],
  accessibility:
    "The page is a region named by its title, and the bar is a region named Payment, not an alert on each page. The day on which things stop is written out. After paying the focus goes to the title, which then says Paid; for somebody who is elsewhere on the page it is read out. The steps say whether they failed or are still to come before their titles.",
  motion: "The bar folds away when it is closed, and not with reduced motion.",
} as const satisfies Item;
