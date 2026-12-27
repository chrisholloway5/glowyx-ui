/** The words of the page of an article, other than those of the sections on it. */
export const articleWords = {
  /** Above its story. */
  story: (name: string) => `About the ${name.charAt(0).toLocaleLowerCase()}${name.slice(1)}`,
  facts: "In numbers",
  goesWith: {
    title: "Stands well beside it",
    text: "What others take along. Nobody pays to stand here.",
  },
  sameWall: (name: string) => `Back to the wall “${name}”`,
  /** When all that we have of it is in the basket already. */
  allYours: (count: number) =>
    count === 1
      ? "The only one we have is in your basket."
      : `All ${count} that we have are in your basket.`,
  most: (count: number) => `${count} is the most in one order, and so many are in your basket.`,
  /** When it was sold while the page was open. */
  soldOut: "Somebody else has just taken the last one.",
  noAnswer: "The shop doesn't answer at the moment, so price and stock may be a little old.",
  again: "Ask again",
  within: (from: number, to: number) =>
    `There in ${from === to ? from : `${from} to ${to}`} working ${to === 1 ? "day" : "days"}`,
};
