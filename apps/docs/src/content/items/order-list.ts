import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "order-list",
  title: "Order List",
  description: "A customer's past orders with their state, what was in them and what can be done.",
  category: "shop-templates",
  family: "orders",
  keywords: [
    "order history",
    "purchases",
    "past orders",
    "customer account",
    "buy again",
    "reorder",
  ],
  makeItYours: [
    {
      text: "`orders` are all orders of the one who is signed in, the newest first. The type leaves out names, emails and addresses, for the list shows none of them: don't send them along.",
      code: "<OrderList orders={orders} />",
    },
    {
      text: "With many orders hand in the first page, how many there are in `total`, and `onFind`, which looks through all of them on your server. The search, the year and the kind stand in the page's address: with `search` your server draws the right list at once.",
      code: '"use client";\n\nexport function YourOrders({ first, total, years, search }) {\n  return (\n    <OrderList orders={first} total={total} years={years} search={search} onFind={findOrders} />\n  );\n}',
    },
    {
      text: "Mark what is no longer sold with `gone`. The order still names it, and Buy again leaves it out and says so. `onAgain` gets the rest and gives back what was `missing` in the end, such as something that has just sold out.",
      code: "<OrderList\n  onAgain={async ({ lines }) => {\n    const { missing } = await addToCart(lines);\n    return { missing };\n  }}\n/>",
    },
    {
      text: "`links` are the addresses of what can be done, with `{number}` in them. Which of them an order offers comes from its state and from the days in it. One without an address isn't offered.",
      code: '<OrderList links={{ track: "/orders/{number}/parcels", return: "/orders/{number}/return" }} />',
    },
    {
      text: "`payment.state` is what your payment provider has told your server about an order that waits for its payment. With `checking` the page says that the payment is being confirmed, and leaves Pay now out: people who come back from their bank's page must not be led to pay twice.",
      code: 'payment: { kind: "bank", label: "Bank transfer", state: "checking" }',
    },
    {
      text: "`now` is the time on your server at which it looked. The page says so, for the list changes only when it is loaded again.",
      code: "<OrderList now={new Date().toISOString()} />",
    },
  ],
  accessibility:
    "A region named by its title. Each order is an article named by its number and its state, and each of its actions names the order as well. The kinds are tabs over one list, and how many orders fit is read out after each choice. The pictures are left out for screen readers, since the names of the goods stand below them.",
} as const satisfies Item;
