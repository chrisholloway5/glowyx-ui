import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "food-menu",
  category: "shop-templates",
  family: "food",
  title: "Restaurant Menu to Order",
  description: "A kitchen's menu with sections that follow the scroll and the order beside it.",
  keywords: [
    "food ordering",
    "online menu",
    "takeaway",
    "delivery",
    "allergen filter",
    "restaurant website",
    "canteen",
    "order online",
  ],
  usage: `import { FoodMenu } from "@/components/food-menu/food-menu";

export default function Page() {
  return <FoodMenu />;
}`,
  makeItYours: [
    {
      text: "The menu stands in `food-menu-data.tsx`: courses, and in each its dishes with a price, what is in them, and a picture where you have one. A course with `served` is only cooked at those times, by the kitchen's own clock, and the page changes with it while it is open.",
    },
    {
      text: "The sample stands still at a Friday noon. Put `at = null` into the data file, and it goes by the clock and by `hours`. While the kitchen is closed the page says from when an order is made.",
      code: "export const at: string | null = null;",
    },
    {
      text: "`contains` names the allergens of a dish, and `[]` says that there are none. Leave it out where the kitchen hasn't said: the filter then leaves the dish out as well, and says why. The same holds for each sauce or size.",
      code: '{ id: "pickles", name: "Pickles of the week", price: "4.80", contains: undefined }',
    },
    {
      text: "Give `onOrder` to a client component of yours: it gets the way, the lines and the sum. Return a sentence if it can't be taken. Work the sum out again on your server, as a browser can send any. Until then the page says that nothing was ordered.",
      code: "<FoodMenu onOrder={async (order) => (await place(order)).problem} />",
    },
    {
      text: "To keep the order when somebody comes back, hold it yourself with `lines` and `onLinesChange`. What a guest had last time goes into `last`: it is checked against today's menu, and what isn't there is named.",
    },
    {
      text: "A dish that is sold by weight says so with `byWeight`. Its `price` is then what one costs about, and the sum says “about” too. A dish with sizes opens a small window. For a note, extras that are free, and things to leave out, put Dish Options in its place.",
      code: '{\n  id: "sea-bream",\n  name: "Whole sea bream",\n  price: "16.80",\n  byWeight: { price: "4.20", per: "100 g", about: "400 g" },\n}',
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the courses, the dishes and the order." },
    { keys: "Enter on a course", action: "Goes to it, and the focus with it." },
    { keys: "Escape", action: "Closes the window of a dish or the order on a phone." },
  ],
  accessibility:
    "Each course is a region with a heading, and the row of links is a navigation in which the current one is marked. The round button of a dish has the dish and its price as its name. What a dish contains is written out, and a dish of which the kitchen hasn't said it says that. What goes into the order is read out with the new sum. A line that can't come along says why, and isn't in the sum. Without scripts the menu can be read, with the telephone above it.",
} as const satisfies Item;
