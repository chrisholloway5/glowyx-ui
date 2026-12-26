import { kinds } from "./projects";

/** The large sentence at the top of the page. */
export const sentence = "Tell me what it is, and who will walk past it.";

/** What somebody can ask for: the kinds of your works, and all else. */
export const topics: readonly string[] = [...Object.values(kinds), "Something else"];

/** What the form offers as a budget. Round figures are enough: they say whether you two fit. */
export const budgets: readonly string[] = [
  "Up to €2,000",
  "€2,000 to €5,000",
  "€5,000 to €15,000",
  "More than €15,000",
  "I don’t know yet",
];

/** What people can add, and how much of it. */
export const files = {
  hint: "A sketch, a photo of the place, a text. Up to 5 files of 10 MB each.",
  accept: "image/*,.pdf,.doc,.docx,.odt,.txt",
  most: 5,
  megabytes: 10,
};

/** What happens after somebody has written. */
export const steps: readonly { title: string; text: string }[] = [
  { title: "You write", text: "Three sentences do. A photo of the place helps more than ten." },
  { title: "We talk", text: "Half an hour, and it costs nothing. I ask more than I say." },
  { title: "I send one page", text: "What I would make, by when, and one price for all of it." },
];
