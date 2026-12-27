import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "shop",
  title: "Online Shop",
  description: "A shop for up to a few thousand articles, from the shelf to the thank-you page.",
  category: "templates",
  keywords: [
    "store",
    "e-commerce",
    "checkout",
    "cart",
    "product page",
    "returns",
    "small business",
  ],
  trades: ["retail"],
  since: "1.0.1",
  pages: [
    {
      path: "/",
      title: "Home",
      does: "Shows the goods on boards, one painted wall for each department, each as large beside the others as it is in life.",
      sections: [
        "announcement-line",
        "site-header-shop",
        "features-strip",
        "product-shelf",
        "shop-campaign",
        "site-footer-shop",
      ],
    },
    {
      path: "/shelves",
      title: "All shelves",
      does: "Finds things while one types, and narrows them by department, colour, stars and price. Each choice stands in the address.",
      sections: ["product-list"],
    },
    {
      path: "/shelves/sweep",
      title: "One wall",
      does: "Has the filters, the counts and the order of one department.",
      sections: ["product-list"],
    },
    {
      path: "/goods/enamel-bucket",
      title: "An article",
      does: "Shows a thing in its colours and sizes, with its measures, the day it arrives, what buyers wrote and what goes with it.",
      sections: ["product-page", "product-details", "product-reviews", "product-shelf"],
    },
    {
      path: "/cart",
      title: "The basket",
      does: "Adds up to the cent with codes, delivery and the tax of the country, and says so when a price or the stock has changed.",
      sections: ["cart-page", "cart-drawer"],
    },
    {
      path: "/checkout",
      title: "The till",
      does: "Takes an order from a guest in four short steps. A payment that is refused, late or unanswered is never charged twice.",
      sections: ["checkout-steps", "site-footer-simple"],
    },
    {
      path: "/orders/thanks",
      title: "Thank you",
      does: "Says that the order is there, whether it is paid, when it comes and what happens until then.",
      sections: ["order-confirmation"],
    },
    {
      path: "/orders",
      title: "My orders",
      does: "Lists the orders made on this device, and finds any other by its number and address. No account is needed.",
      sections: ["order-list"],
    },
    {
      path: "/orders/order",
      title: "Where is it?",
      does: "Follows the parcel of one order to the door, or to the counter where it is fetched.",
      sections: ["order-tracking"],
    },
    {
      path: "/orders/return",
      title: "Send something back",
      does: "Goes in four steps from what doesn't suit to its label, for money, another size or credit.",
      sections: ["return-request"],
    },
    {
      path: "/delivery",
      title: "Delivery and returns",
      does: "Says for each country what a parcel costs, when it is there and how something goes back.",
      sections: ["delivery-returns"],
    },
    {
      path: "/terms",
      title: "Terms",
      does: "Says what holds for an order. A sample text with gaps, which says so until yours stands there.",
      sections: ["legal-page"],
    },
    {
      path: "/privacy",
      title: "Privacy",
      does: "Says what the shop keeps about its buyers, what for and for how long. A sample too.",
      sections: ["legal-page"],
    },
    {
      path: "/404",
      title: "For a wrong address",
      does: "Names the page that was probably meant, and the walls of the shop.",
      sections: ["not-found-page"],
    },
  ],
  look: {
    pairing: "font-pairing-public",
    settings: { brand: "orange", gray: "sand", corners: "medium", depth: "quiet" },
  },
  makeItYours: [
    {
      text: "The articles stand in `content/shelves/`, one file for each department. With a shop system, ask it in `content/goods.ts`. The pages, the filters, the search, the site map and what search engines are told follow from that one list.",
    },
    {
      text: "The departments with their paint, the countries with their currency, tax and parcels, the days on which nothing leaves and the time for a return stand in `content/shop.ts`.",
    },
    {
      text: "The name, the address, the telephone and every page stand in `content/pages.ts`. Most other words are in `content/words.ts`, `content/till-words.ts` and `content/order-words.ts`, and those of a section in its own file that ends in `-data`.",
    },
    {
      text: "The pictures lie in `public/goods/`, cut out, so that a thing can stand on its board beside the others in its true size. With photographs that have a background set `shelvesLook` in `content/shop.ts` to `cards`.",
    },
    {
      text: "Goods, stock, prices, codes, orders, payment and returns are all asked in `lib/server.ts`. A stand-in in the browser answers until your server does, and the pages say that nothing is sold. The README names what a server has to check again, above all each price.",
    },
    {
      text: "The sums are worked out in one file, `lib/sums.ts`, in whole cents, or whole yen. Your server can use the same file.",
    },
    {
      text: "The look stands in `content/look.ts`, `app/look.css` and `app/globals.css`, where the blue rail of the sign is. Two places don't follow a new colour by themselves: `colour` in `content/pages.ts` and `app/icon.svg`.",
    },
    {
      text: "The terms and the privacy notice are samples with gaps, for a shop that doesn't exist. They are no legal advice. Fill the gaps in `content/legal.tsx`, and have a lawyer read them.",
    },
  ],
  size: {
    limit: 550_000,
    styles: 110_000,
    why: "The page of an article is the heaviest: it has the pictures with their large view, the choice of a kind, the day of delivery, the reviews with their filters and a shelf. The others take between 375,000 and 470,000, since each has the header with its menus, a search that answers while one types and a basket that opens beside the page. All pages share one file of styles for some 300 pieces, from the filters to the label of a return.",
  },
  accessibility:
    "Each page has one h1 and a title of its own, and begins with a link to its content. What changes in the basket, in a list or at the till is said to screen readers, and a fault stands beside its field and takes the focus. The choice of colour has its name in words.",
} as const satisfies Item;
