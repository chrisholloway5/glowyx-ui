import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "food-order-tracking",
  category: "shop-templates",
  family: "food",
  title: "Order on Its Way",
  description: "A meal being cooked and brought: when it comes, how far it is, and whom to ask.",
  keywords: [
    "food delivery tracking",
    "order status",
    "live order",
    "delivery map",
    "rider",
    "takeaway",
    "estimated arrival",
    "rate your order",
  ],
  makeItYours: [
    {
      text: "Pass `onRefresh` from a file that begins with “use client”. It is asked every 30 seconds, or as `every` says, not while the tab is hidden, and no more once the food has come. If you have a line open to your server, pass each newer `status` in place of it.",
      code: '<FoodOrderTracking\n  order={order}\n  status={status}\n  onRefresh={async ({ signal }) => {\n    const reply = await fetch("/api/orders/72", { signal });\n    if (!reply.ok) throw new Error("No news");\n    return reply.json();\n  }}\n/>',
    },
    {
      text: "`status` is what your server knows. `at` may be as exact as you like: the page makes steps of five minutes of it, moves it once a minute at the most, and keeps what it said while that is nearly right. `heardAt` is when the kitchen or the rider was heard last. After three minutes the page says so, and the bar stands still.",
      code: '{\n  stage: "riding",\n  heardAt: "2026-10-09T19:12:40+01:00",\n  at: "2026-10-09T19:23:10+01:00",\n  rider: { name: "Ravi", by: "Comes by bicycle", ring: "tel:+351210555019" },\n  stops: 1,\n  along: 0.45,\n}',
    },
    {
      text: "The stages are `waiting`, `refused`, `cooking`, `ready`, `riding`, `lost`, `door` and `here`. With `late` the page says first that it gets later, and why. With `refusal` it says what becomes of the money.",
      code: '{ late: { was: "2026-10-09T19:25:00+01:00", reason: "The oven had to cool down." } }',
    },
    {
      text: "The map is drawn from `plan` in the data file, and its streets are made up. `plan={null}` leaves it out, as the bar is enough. `map` takes a map of your own in its place: ask people first if it loads from somebody else.",
      code: "<FoodOrderTracking plan={null} />",
    },
    {
      text: "Give the rider's number through your telephone system, so that it only holds for this order, and a first name is enough. For food that is collected set `way` to `collection` in `order`: the page then says the number for the counter, and shows neither a rider nor a map.",
    },
    {
      text: "`onRate` takes the stars, `onMissing` the dishes that didn't come. Until you pass them the page says that nothing was sent. The sample stands still at one moment: put `at = null` into the data file, and it goes by the clock.",
      code: "export const at: string | null = null;",
    },
  ],
  accessibility:
    "A region named by its title. The four parts are an ordered list in which the present one is marked and says “now”. A new part, a stop less and each delay of ten minutes or more are read out politely in one sentence; a time that moves by itself isn't. The map is a picture whose name says how much of the way is done. What came of the stars and of a missing dish takes the focus.",
  motion:
    "The present part of the bar moves softly while there is news. With reduced motion it stands still, half filled.",
} as const satisfies Item;
