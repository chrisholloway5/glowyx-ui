import { pages } from "./site";

/** The pages that "g" and a letter lead to. */
export const pageKeys = [
  { keys: "g then s", page: pages.start },
  { keys: "g then o", page: pages.orders },
  { keys: "g then c", page: pages.customers },
  { keys: "g then p", page: pages.products },
  { keys: "g then r", page: pages.report },
  { keys: "g then h", page: pages.changes },
];

/** What the question mark shows. The keys themselves are set where they work. */
export const keyGroups = [
  {
    title: "Everywhere",
    items: [
      { keys: ["mod+k", "/"], label: "Find an order, a customer, a product or a page" },
      { keys: "z", label: "Take the last change back" },
      { keys: "?", label: "Show these keys" },
      { keys: "mod+b", label: "Fold the sidebar" },
    ],
  },
  {
    title: "In a list",
    items: [
      { keys: ["j", "k"], label: "Next and previous row" },
      { keys: "enter", label: "Open the row" },
      { keys: "x", label: "Tick the row" },
      { keys: "e", label: "Do the step that is due, for the row or all ticked ones" },
      { keys: "w", label: "Work through the list from the top" },
    ],
  },
  {
    title: "In an order",
    items: [
      { keys: "e", label: "Do the step that is due, and go on to the next order" },
      { keys: ["j", "k"], label: "Look at the next and the previous order" },
      { keys: "h", label: "Put it on hold" },
      { keys: "c", label: "Change the address, the day or the note" },
      { keys: "u", label: "Back to the list" },
    ],
  },
  {
    title: "Go to",
    items: pageKeys.map(({ keys, page }) => ({ keys, label: page.title })),
  },
];
