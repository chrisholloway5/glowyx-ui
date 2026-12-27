import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "delivery-returns",
  title: "Delivery and Returns",
  description:
    "What sending costs and how long it takes, by country, and how to send something back.",
  category: "shop-templates",
  family: "checkout",
  keywords: [
    "shipping costs",
    "shipping policy",
    "return policy",
    "refund",
    "delivery time",
    "exchange",
  ],
  makeItYours: [
    {
      text: "`places` are the countries you send to, each with its ways, prices and working days. Several countries with the same prices are one place, and one that pays in its own money has a `currency`. Take the numbers from where your checkout has them, so that both say the same.",
      code: '<DeliveryReturns\n  places={[\n    {\n      id: "AT",\n      label: "Austria",\n      ways: [{ label: "Standard", price: "5.90", freeFrom: "60.00", days: [1, 3] }],\n    },\n  ]}\n/>',
    },
    {
      text: '`look="all"` shows every country below each other, for a shop with few of them. Visitors without scripts see them like this always.',
      code: '<DeliveryReturns look="all" />',
    },
    {
      text: "`defaultPlace` is the country that shows at the start. Hand in the one you know from the cart or from the visitor's last choice, which `onPlaceChange` tells you.",
      code: '<DeliveryReturns defaultPlace="DE" />',
    },
    {
      text: "The days, the steps and what can't be sent back are samples. The law of your country says what people have a right to. Write what is true for your shop.",
      code: '<DeliveryReturns returnDays={30} exceptions={["Fresh food"]} />',
    },
  ],
  accessibility:
    "A region named by its title, with one heading for each half. The countries are a labelled list to choose from, and the prices of the chosen one are read out. The steps are a numbered list.",
} as const satisfies Item;
