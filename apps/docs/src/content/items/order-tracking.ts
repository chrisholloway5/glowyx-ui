import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "order-tracking",
  title: "Parcel Tracking",
  description: "Where a parcel is, looked up without an account, and what to do when it is late.",
  category: "shop-templates",
  family: "orders",
  keywords: ["track order", "shipment", "delivery status", "parcel", "order status", "guest order"],
  makeItYours: [
    {
      text: "`order` is what your server knows of the order that the link names. Without one, `null`, the page asks for the number and the email.",
      code: "<OrderTracking order={await parcelsOf(params.number)} />",
    },
    {
      text: "Whoever has the link can open this page, and links in mails are passed on. The sample shows what they may see: the day, the town and the news of the carrier. A name, a street, the goods, a neighbour's name and the code to collect with belong into `whole`. Send it only to somebody who has said who they are, with `isKnown`. What was sent can be read by everybody, whether the page shows it or not.",
      code: "const isKnown = await isTheirOrder(session, number);\n\nconst order = {\n  number,\n  asOf: new Date().toISOString(),\n  isKnown,\n  parcels: parcels.map(({ whole, ...parcel }) => (isKnown ? { ...parcel, whole } : parcel)),\n};",
    },
    {
      text: "`onFind` looks for the number and the email together. Say the same whichever of them is wrong, and allow a few tries an hour: numbers can be guessed. Without it the page knows one order, 5306 of ida@example.com, and under an order of yours nobody is asked for an email.",
      code: '"use client";\n\nexport function YourTracking({ order }) {\n  return <OrderTracking order={order} onFind={findOrder} onRefresh={({ number }) => ask(number)} />;\n}',
    },
    {
      text: "`onRefresh` asks again each minute, only while a parcel is out for delivery and somebody looks at the page. When nobody answers, the last news stay, with their time. What you give back is shown as it is: remember on your server who has given the email, or the page folds up again after a minute.",
      code: "<OrderTracking onRefresh={askAgain} refreshEvery={120_000} />",
    },
    {
      text: "When the carrier names a new day, hand it in as `arrives`, with the old one as `promised`: the page then says that it is late. For a parcel that is lost, offer both ways out in `next`, and let people choose.",
      code: 'next: {\n  actions: [\n    { label: "Send it again", href: "/orders/5306/again" },\n    { label: "Give me the money back", href: "/orders/5306/refund" },\n  ],\n}',
    },
    {
      text: "`map` is a place for a map of the shop where a parcel is collected. All that it shows has to stand in words as well.",
      code: "<OrderTracking map={<YourMap />} />",
    },
  ],
  accessibility:
    "A region named by its title, which is the day. The parcels are a group of buttons that say which one is shown. The way is an ordered list with the current step marked, and what went wrong stands in it in words. News that come by themselves are read out once. After a search the focus goes to the answer.",
} as const satisfies Item;
