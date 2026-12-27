/** What a part of the page stands on. The colours of each are in app/globals.css. */
export type Ground = "paper" | "lime" | "ink";

/** For the element that holds the part. `dark` gives everything inside the colours for a dark ground. */
export const groundOf: Readonly<Record<Ground, string>> = {
  paper: "on-paper",
  lime: "on-lime",
  ink: "dark on-ink",
};

/** The colour alone, for the edge between two parts. */
export const colourOf: Readonly<Record<Ground, string>> = {
  paper: "var(--background)",
  lime: "var(--lime)",
  ink: "oklch(0.15 0.008 116)",
};
