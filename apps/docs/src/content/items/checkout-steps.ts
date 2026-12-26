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
      text: "`onPlaceOrder` gets what was entered, the way to pay and the sum on the button. Compare that sum with your server's, and charge your own. Give back `{ number }`, or `{ error, notCharged: true }` with the reason, which then stands below the button.",
      code: '"use client";\n\nexport function YourCheckout({ items }) {\n  return <CheckoutSteps items={items} onPlaceOrder={placeOrder} onStep={checkStep} />;\n}',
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
      text: "What is typed is kept in the browser until the tab is closed, under the name in `keepAs`. `null` keeps nothing.",
    },
  ],
  accessibility:
    "A region named by its title. Each step is a region with a heading that says its number and where it stands. After Continue the focus goes to the next heading, and Back brings the step before with all that was typed. Folded fields are out of the way of Tab, and their answers can be read. Continue is never out of use: it says at each field what is missing.",
} as const satisfies Item;
