import type { BuyingGroupLabels } from "../components/ui/buying-group.js";

const inSentence = (name: string) =>
  /^\p{Lu}\p{Lu}/u.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1);

/** The words of a Buying Group in English. */
export const buyingGroupWords: BuyingGroupLabels = {
  for: "For",
  neutral: "Neutral",
  against: "Against",
  unknown: "Unknown",
  stanceOf: (name) => `Stance of ${name}`,
  partOf: (name) => `Part of ${name}`,
  nobody: (part) => `Nobody known who ${inSentence(part)}`,
  add: (part) => `Add somebody who ${inSentence(part)}`,
  missing: "Missing",
  other: "Other",
  strong: (name) => `Knows ${name} well`,
  some: (name) => `Knows ${name} a little`,
  none: "Nobody of us knows them",
  last: "last",
  found: (part) => `Somebody who ${inSentence(part)} is known now`,
  failed: "The change could not be saved.",
};
