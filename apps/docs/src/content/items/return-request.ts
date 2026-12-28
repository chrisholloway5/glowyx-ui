import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "return-request",
  title: "Send Something Back",
  description: "Pick goods, give a reason, choose money or exchange and get the label.",
  category: "shop-templates",
  family: "returns",
  keywords: ["return", "refund", "exchange", "return label", "rma", "send back", "guest return"],
  makeItYours: [
    {
      text: "Hand in `order` only for somebody who is signed in or whom your server knows. For everybody else, such as a guest who comes from an email, hand in `null`: the page then asks for the number and the email, and `onFind` looks for both together. Say the same whichever of them is wrong. The page needs neither a name nor an address, so leave them out.",
      code: '"use client";\n\nexport function YourReturn({ order }) {\n  return <ReturnRequest order={order} onFind={findOrder} onSend={registerReturn} />;\n}',
    },
    {
      text: "`onSend` registers the return and gives back its `number`, with the `label`, a `code` and the last day in `sendBy`. All that it gets comes from a browser: look up the prices and the days again. When your sum is another one, give back `{ error, refund }` and register nothing: the page shows it, and people send it once more. Without `onSend` nothing is registered, and the page says so at its end.",
      code: 'async function registerReturn(request) {\n  // An answer may have been lost: then it is here already.\n  const known = await returnWithId(request.id);\n  if (known) return known;\n  const refund = await refundOf(request);\n  // A gift comes without a sum, since the page shows none.\n  if (request.refund !== null && refund !== request.refund) return { error: "", refund };\n  const { number, code } = await register(request);\n  return { number, code, label: { href: labelOf(number) }, sendBy: "2026-01-26" };\n}',
    },
    {
      text: "Keep the `id` of the request, and look for it before anything else: when it is there, an answer was lost, so give back what you gave then. The page sends the very same request once more, also after a reload. After a refusal or a change it has a new `id`, and so it has in another tab: look also whether the goods are on their way back already, or they are paid back twice. When something was changed after a lost answer, `replaces` names the requests in place of which it was made: end those that you have.",
    },
    {
      text: "The last day stands in `returnBy` of the order, or of a line where it is another one. What is over stays in the list with its date, and what is broken or wrong leads to `problem`, where the days don't count. `reasonRequired` is off, for in many countries nobody has to say why.",
      code: 'lines: [\n  { ...coat, returnBy: "2026-02-17" },\n  { ...bag, notReturnable: "Sale goods can be exchanged in the shop, not sent back." },\n]',
    },
    {
      text: "`exchanges` of a line are the sizes that it can be changed for. Hold the chosen one when the request comes in. Without any, that line is paid back.",
      code: 'exchanges: [\n  { value: "rain-coat-moss-l", label: "L" },\n  { value: "rain-coat-moss-xl", label: "XL", soldOut: true },\n]',
    },
    {
      text: "`ways` are how it can go back, each with what it costs. That is taken off the money, and said before. For what is the shop's fault, a reason with `fault`, nothing is taken.",
      code: 'ways={[\n  { value: "point", title: "Leave it at a parcel shop", text: "They print the label.", price: "0" },\n  { value: "pickup", title: "We fetch it", text: "On a day you choose.", price: "4.90" },\n]}',
    },
    {
      text: "With `isGift` the page shows no price. It offers credit and an exchange before the money, and says that the money goes to the one who paid. Write to them only then. What was sent can be read by everybody, so leave the prices and the card out on your server.",
      code: 'const gift = {\n  ...order,\n  isGift: true,\n  lines: order.lines.map(({ was, ...line }) => ({ ...line, price: "0", total: "0" })),\n  returns: order.returns?.map(({ refund, ...rest }) => rest),\n  amounts: { goods: "0", shipping: "0", total: "0", taxes: [] },\n  payment: { ...order.payment, last4: undefined },\n};\n\nreturn <ReturnRequest order={gift} />;',
    },
    {
      text: "What was entered is kept in the browser until the tab is closed, so that a reload loses nothing. `keepAs` is the start of its name, and `null` keeps nothing.",
      code: "<ReturnRequest keepAs={null} />",
    },
  ],
  accessibility:
    "A region named by its title. The four steps are an ordered list that says which one this is, and each step gives the focus to its heading. Each tick, number and reason names its goods. What a choice costs or gives is part of its name. When something is missing, the page says what, and nothing that was chosen gets lost.",
} as const satisfies Item;
