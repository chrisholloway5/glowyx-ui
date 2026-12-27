import { name } from "./product";
import { locale } from "./words";

/** The words of the first page. The list of all sheets there writes itself from content/handbook/. */
export const home = {
  lead: `${name} sends drawings to a pen plotter, from JavaScript, from Python or from a terminal. This is how.`,
  begin: "Begin with a first plot",
  picture:
    "A sheet of A5 with rulers along two edges. On it one long green line swings from side to side in ever smaller curves, like a woven ribbon.",
  /** Both are worked out from the drawing, in metres and in seconds. */
  length: (metres: number) =>
    `One line, ${metres.toLocaleString(locale, { maximumFractionDigits: 1 })} m long`,
  time: (seconds: number, speed: number) =>
    `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s at ${speed} mm/s`,
  code: {
    title: "This draws it",
    text: "Points in millimetres, a sheet of paper, and a machine at the other end of the cable. Change a number, and it is another drawing.",
  },
  contents: "All sheets",
  older: (version: string) => `The handbook of version ${version}`,
  news: "What's new",
  allNews: "All versions, and what each of them changes",
};
