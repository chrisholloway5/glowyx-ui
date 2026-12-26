import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sample-pictures",
  title: "Sample Pictures",
  description:
    "Original drawn scenes that stand in for photographs in templates, in the theme's colours.",
  exports: [
    "Picture",
    "SamplePicture",
    "SamplePictureOwnProps",
    "SamplePictureProps",
    "SampleScene",
  ],
  size: {
    limit: 7000,
    why: "It is ten drawings, and a scene is chosen by its name. A server draws them, so a page only carries them when a client component does.",
  },
} as const satisfies Item;
