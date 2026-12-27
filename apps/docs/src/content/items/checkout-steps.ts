import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "checkout-steps",
  title: "Checkout in Steps",
  description: "A checkout that asks one thing at a time and folds each answer into a line.",
  category: "shop-templates",
  family: "checkout",
  keywords: ["checkout", "order", "payment", "shipping", "address", "wizard", "guest checkout"],
  makeItYours: [
    {
      text: '`onPlaceOrder` gets what was entered, the way to pay and the sum on the button. All of it comes from a browser: look up prices, stock and codes again on your server. When its sum is another, charge nothing and give back `{ error, step: "check", amounts }`: the button then says the new sum, and people press it once more. Else give back `{ number }`. Without `onPlaceOrder` nothing is ordered, and the page says so at its end.',
      code: '"use client";\n\nexport function YourCheckout({ items }) {\n  return (\n    <CheckoutSteps\n      items={items}\n      onStep={checkStep}\n      onPlaceOrder={placeOrder}\n      onCheckOrder={findOrder}\n    />\n  );\n}',
    },
    {
      text: "Keep the `id` of the order on your server, and place no second one with the same. It stays the same when an answer was lost, also after a reload, and is a new one after a refusal. `onCheckOrder` gets that id and says how it ended. The page asks it when it is loaded again, such as after the way over a bank's page. Two tabs have two ids: take the cart away with the order, so that the second one finds it empty.",
    },
    {
      text: "The page adds up goods, delivery and `extras`, such as a discount of the cart with a minus. For a tax that comes on top, let `onStep` give back `amounts` for each step: your sums stand there until something else is chosen.",
      code: 'async function checkStep(step, values) {\n  const { total, tax, delivery, goods } = await priceOf(values);\n  return {\n    amounts: { goods, delivery, total, tax: null, extras: [{ label: "Sales tax", value: tax }] },\n  };\n}',
    },
    {
      text: "Hand in the fields of your payment provider as `payment`. They stay on the page while their step is folded, and nothing typed there ever reaches this page: it isn't kept, and it isn't in the order.",
      code: "<CheckoutSteps payment={<YourProvidersFields />} />",
    },
    {
      text: "`ways` has what can be had in each country, with the price and the days, and the shops where people can collect. The ways without `countries` are for all the others. When somebody changes the country, the delivery is asked again and says why.",
      code: 'ways={[\n  {\n    countries: ["AT"],\n    options: [\n      { value: "standard", title: "Standard", arrives: ["2026-01-14", "2026-01-16"], price: "5.90" },\n    ],\n  },\n  { options: [] },\n]}',
    },
    {
      text: "Give what you know of the buyer in `known`, by the names of the fields, or their addresses in `saved`. The checkout then begins at the first thing that is missing.",
      code: '<CheckoutSteps\n  known={{ email: "ida@example.com", "delivery.country": "AT" }}\n  saved={[{ id: "home", label: "Home", usual: true, address: home }]}\n/>',
    },
    {
      text: "What is typed is kept in the browser until the tab is closed, under the name in `keepAs` and the `email` in `known`, so that the next buyer at the same computer finds nothing of it. The way to pay isn't kept, nor what is typed into your provider's fields. When people sign out, call `clearDraft` with that name. `null` keeps nothing.",
    },
  ],
  accessibility:
    "A region named by its title. Each step is a region with a heading that says its number and where it stands. After Continue the focus goes to the next heading, and Back brings the step before with all that was typed. Folded fields are out of the way of Tab, and their answers can be read. Continue is never out of use: it says at each field what is missing.",
} as const satisfies Item;
