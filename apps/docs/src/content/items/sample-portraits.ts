import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sample-portraits",
  title: "Sample Portraits",
  description: "Twelve drawn people who don't exist, in the place of portrait photographs.",
  exports: ["SamplePortrait", "SamplePortraitOwnProps", "SamplePortraitProps"],
} as const satisfies Item;
