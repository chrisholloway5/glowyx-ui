import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "order-confirmation",
  title: "Order Confirmation",
  description: "Thank you, what happens next, when it comes, and everything that was ordered.",
  category: "shop-templates",
  family: "checkout",
  keywords: ["thank you page", "order", "receipt", "order success", "checkout", "delivery date"],
  makeItYours: [
    {
      text: "`order` is the order as your server has it, and `payment.state` what your payment provider has told your server. Never take it from the address: people come back from a bank's page before the money is there. With `checking` the page says that nothing needs to be done and asks nobody to pay twice, and with `failed` that no money was taken.",
      code: '<OrderConfirmation\n  order={{ ...order, payment: { ...order.payment, state: "checking" } }}\n/>',
    },
    {
      text: "The link in the email is passed on and stays in the history of shared computers. Send `customer` and `addresses` only to somebody who has signed in or has just paid in this browser. For everybody else leave them out on your server, with the card's digits, the code for the shop and the carrier's news, which may name a neighbour: what was sent can be read by everybody, whether the page shows it or not. The page then says that they aren't shown, and `unlock` leads to where people say who they are.",
      code: "const order = await orderOf(number);\nconst { customer, addresses, pickupCode, ...open } = order;\nconst forAll = {\n  ...open,\n  payment: { ...open.payment, last4: undefined },\n  shipments: open.shipments.map((shipment) => ({ ...shipment, events: [] })),\n};\n\nreturn <OrderConfirmation order={isTheirs ? order : forAll} />;",
    },
    {
      text: "`onChangeEmail` corrects a mistyped email and sends the confirmation again. Allow it for a few hours, a few times, and only to the one who ordered. Give back `{ error }` when it can't be done, and pass `null` once it is too late: the email then stands there without a button. Without it the page says that nothing was changed.",
      code: '"use client";\n\nexport function YourConfirmation({ order }) {\n  return (\n    <OrderConfirmation\n      order={order}\n      onChangeEmail={(email) => changeEmail(order.number, email)}\n      onCreateAccount={(password) => createAccount(order.number, password)}\n    />\n  );\n}',
    },
    {
      text: "For a transfer that people make themselves, `payment.transfer` has the account and the reference. Each line can be copied, and the page says by when.",
      code: 'payment: {\n  kind: "bank",\n  label: "Bank transfer",\n  state: "open",\n  until: "2026-01-19",\n  transfer: { holder: "Pellwick GmbH", iban: "AT61 1904 3002 3457 3201", reference: "PW-5307" },\n}',
    },
    {
      text: "Several parcels go into `parcels`, each with its day and its goods. An order to collect has `pickup`, with the code in `pickupCode`. A day that has gone by is no longer promised.",
      code: 'parcels: [\n  { arrives: "2026-01-13", lines: [{ lineId: "line-1" }] },\n  { arrives: "2026-01-16", lines: [{ lineId: "line-2" }] },\n]',
    },
    {
      text: "The page orders nothing, so a reload is safe. Let your checkout replace its own address with this one, and Back doesn't lead into a finished checkout. When it comes here without loading a page, set `focusTitle`: the title is then read out.",
      code: "<OrderConfirmation order={order} focusTitle />",
    },
  ],
  accessibility:
    "A region named by its title, which says in words that it worked. The order number is read digit by digit, and so is the code to collect with. The steps are an ordered list with the current one marked. Changed emails and errors are read out, and none of it is a message that goes away.",
} as const satisfies Item;
