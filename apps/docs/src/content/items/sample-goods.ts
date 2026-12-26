import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sample-goods",
  title: "Sample Goods",
  description:
    "Original drawn products in several views and colours, in place of product photographs.",
  exports: [
    "GoodPicture",
    "SampleGood",
    "SampleGoodName",
    "SampleGoodOwnProps",
    "SampleGoodProps",
    "SampleGoodView",
    "ShopPicture",
    "ShopPictureOwnProps",
    "ShopPictureProps",
    "sampleGoodNames",
  ],
  size: {
    limit: 10_500,
    why: "It is sixteen drawings and the rooms they stand in, and a good is chosen by its name. A server draws them, so a page only carries them when a client component does, and samples leave an app with its first photographs.",
  },
} as const satisfies Item;
