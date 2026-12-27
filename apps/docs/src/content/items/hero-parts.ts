import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "hero-parts",
  title: "Hero Parts",
  description: "The frame, headline, text and actions every hero and page opening is made of.",
  exports: [
    "Hero",
    "HeroActions",
    "HeroActionsProps",
    "HeroCopy",
    "HeroCopyProps",
    "HeroEyebrow",
    "HeroEyebrowProps",
    "HeroMedia",
    "HeroMediaOwnProps",
    "HeroMediaProps",
    "HeroNote",
    "HeroNoteProps",
    "HeroOwnProps",
    "HeroProps",
    "HeroText",
    "HeroTextProps",
    "HeroTitle",
    "HeroTitleOwnProps",
    "HeroTitleProps",
  ],
} as const satisfies Item;
