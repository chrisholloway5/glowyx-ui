import type { Campaign } from "@/components/shop-campaign/shop-campaign-data";
import { StillLife } from "@/components/still-life";
import { addressOf, goodsPath } from "./pages";

/**
 * The first that runs is drawn, by its days. They are looked at when the site is built, so on a site of plain files
 * build it anew on the day one begins or ends. What a code does is up to your server.
 */
export const campaigns: readonly Campaign[] = [
  {
    kicker: "The big clean",
    title: "Start at the top, and let the dust fall",
    description:
      "First the cobwebs, then the shelves, then the floor. With the code SPRING10 all that you need for it costs a tenth less.",
    terms:
      "On everything in the shop, once for each order. What is reduced already is reduced further.",
    action: { label: "Begin at the top", href: addressOf("/shelves/sweep") },
    picture: (
      <StillLife
        of="wash"
        things={[
          ["cobweb-brush"],
          ["enamel-bucket", "White"],
          ["feather-duster"],
          ["hand-brush", "Blue"],
          ["dustpan", "Red"],
        ]}
      />
    ),
    until: "2027-05-31",
  },
];

/** What stands there when none of them runs. `null` leaves the section out. */
export const fallback: Campaign | null = {
  kicker: "From the counter",
  title: "What people ask us, in 64 pages",
  description:
    "The Weekly Round is our small book: which day for what, how to mend what breaks, and what you can leave alone.",
  action: { label: "Look into it", href: `${goodsPath}weekly-round` },
  picture: (
    <StillLife of="mend" things={[["beeswax-polish"], ["weekly-round"], ["darning-mushroom"]]} />
  ),
};
