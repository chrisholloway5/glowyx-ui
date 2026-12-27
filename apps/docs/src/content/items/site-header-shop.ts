import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-header-shop",
  category: "website-templates",
  family: "site-headers-special",
  trades: ["retail"],
  title: "Shop Header",
  description: "A wide search, the account and the cart, with the departments in a row beneath.",
  keywords: [
    "store header",
    "ecommerce navigation",
    "search bar with suggestions",
    "cart button",
    "mega menu",
    "product categories",
    "online shop",
  ],
  stage: true,
  usage: `// Everything but the button of the cart stays on your server.
export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeaderShop cart={<OpenCart />} />
      <main id="main">{children}</main>
    </>
  );
}`,
  makeItYours: [
    {
      text: "The departments stand in `site-header-shop-data.tsx`, each with its sorts and a small picture for a phone. Put those first that people come for: on a narrow page the last ones go to More. `path` marks the one people are in.",
      code: '<SiteHeaderShop path="/c/lamps" />',
    },
    {
      text: "The search is a form that leads to `searchAction` with the words as `?q=`. While people type, `suggest` asks your server for goods and places. Our sample looks through the goods of the sample shop, in `site-header-shop-suggest.tsx`. Yours comes from a client component, as every function does.",
      code: '<SiteHeaderShop\n  searchAction="/search"\n  suggest={({ query, signal }) =>\n    fetch(`/api/suggest?q=${encodeURIComponent(query)}`, { signal }).then((answer) => answer.json())\n  }\n/>',
    },
    {
      text: "Leave `cartCount` out until you know it: 0 says that the cart is empty. With `onOpenCart` the button opens your cart beside the page, and without it it is a link to `cartHref`.",
      code: "<SiteHeaderShop cartCount={cart.count} onOpenCart={() => setOpen(true)} />",
    },
    {
      text: "To leave the rest of the header on your server, pass a button of your own as `cart`, such as the one of Cart Drawer.",
    },
    {
      text: "A new count is read out by a screen reader. If your page says it by itself, as a toast does, set `announceCart={false}`, or people hear it twice.",
    },
    {
      text: "For one sentence above it, such as a sale, put Announcement Line before it.",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes through the first row and then along the departments. The second row comes back when the focus gets there.",
    },
    {
      keys: "Enter or Space on a department",
      action: "Opens its panel. Tab goes on into it, and Escape closes it.",
    },
    {
      keys: "Arrow Down in the search",
      action: "Goes to the first suggestion. Enter then leads there.",
    },
    { keys: "Enter in the search", action: "Leads to all results for the words." },
  ],
  accessibility:
    "The page's header, so put it before `main`, after a skip link. The search is a search landmark, and it says how many suggestions there are. The cart's name has the count in it, such as “Cart, 2 items”, and says no number before it is known. On a narrow window the words under the icons can't be seen, and are still their names. Without scripts the search works and each department is a plain link.",
  motion:
    "On the way down the second row slides behind the first in 200 ms, and it is back as soon as people turn round. It stays while a panel is open or somebody types in it. The header keeps its height, so the page doesn't move. With reduced motion it comes and goes at once.",
} as const satisfies Item;
