import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sample-people",
  title: "Sample People",
  description: "Twenty-four invented people with roles, teams and avatars for app templates.",
  exports: [
    "PersonLine",
    "PersonLineOwnProps",
    "PersonLineProps",
    "SamplePerson",
    "personById",
    "samplePeople",
  ],
} as const satisfies Item;
