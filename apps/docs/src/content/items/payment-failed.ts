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
      text: "Your server lets one payment at a time begin for a bill, as a second window or an old email doesn't know of the first. It looks whether the bill is still to be paid and marks it as `checking` in one step, and only then asks your provider. Each try has a key of its own there: with the bill's `number` alone, a second try could get the first refusal once more.",
      code: '// Two presses at the same time: one of them changes no row.\nconst { count } = await db.bill.updateMany({\n  where: { number, status: { in: ["open", "stopped"] } },\n  data: { status: "checking", tries: { increment: 1 } },\n});\nif (count === 0) return { wasPaid: await isPaid(number), isUnderWay: true };',
    },
    {
      text: "Nothing in return counts as paid, so give every other answer a name, and throw for one that is none, such as a 500. After that the button asks `check` instead of paying again. Say `failed` there only once no payment for the bill is under way any more.",
      code: 'async function pay(how: "same" | "another") {\n  const answer = await payBill(bill.number, how);\n  if (answer.wasPaid) return { status: "paid", before: true };\n  if (answer.isUnderWay) return { status: "unclear" };\n  if (answer.refused) return { error: answer.reason, notCharged: true };\n  if (!answer.isPaid) throw new Error("Nobody knows yet");\n}',
    },
    {
      text: "The link in an email works for whoever holds it. Leave `account` out there, and send the page nothing but the bill. For a link that has run out pass `bill={null}`. Inside the app, `account` brings the name, the bill as a file and the way back.",
      code: '<PaymentFailed\n  bill={bill}\n  account={{\n    name: "Harbour Studio",\n    billHref: "/bills/TOL-0014.pdf",\n    home: { label: "Back to Billing", href: "/settings/billing" },\n  }}\n/>',
    },
    {
      text: "`status` is `open`, `checking`, `stopped` or `paid`. While a payment is under way say `checking`, or somebody who loads the page again could pay twice. For a bill that was paid long ago an old email leads to `paid`, and never back to `open`.",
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
