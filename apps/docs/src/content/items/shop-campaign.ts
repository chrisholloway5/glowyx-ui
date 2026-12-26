import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "shop-campaign",
  title: "Shop Campaign",
  description: "A season or a sale: a picture, a sentence, its terms, and goods that it is about.",
  category: "shop-templates",
  family: "shop-home",
  keywords: ["sale", "promotion", "season", "collection", "shop banner", "offer", "discount"],
  makeItYours: [
    {
      text: "Give a campaign its first and its last day, and it comes and goes by itself, in the time zone of your shop. The sample is told from a day of its own: delete the line `now` in the data file, and the clock of your server decides. A page that is built once and never again would keep an old sale, so have it drawn anew each day: in Next.js, `export const revalidate = 3600`.",
      code: '<ShopCampaign\n  campaigns={[winterSale, springGlazes]}\n  fallback={allYearRound}\n  timeZone="Europe/Vienna"\n/>',
    },
    {
      text: "Write into `terms` what the sale leaves out, and what a crossed-out price was: in many countries it has to be the lowest one of the last 30 days. The last day stands there in words. There is no clock that counts down, as a sale that begins again each morning is a false one.",
    },
    {
      text: "From a page on the server, pass `labels` that are texts, and change those that are functions, such as `from`, in the data file.",
    },
    {
      text: '`look="over"` lays the words over the calm side of one large picture, and below it on a phone. `look="pair"` shows two campaigns beside each other. Both leave out the goods.',
      code: '<ShopCampaign look="pair" title="On at the moment" campaigns={[winterSale, springGlazes]} />',
    },
  ],
  accessibility:
    "A region named by the campaign's title. The words are text and never part of a picture, and the button says where it leads. On a wide page they stand on a plain ground that fades into the picture, so any photograph leaves them readable.",
} as const satisfies Item;
