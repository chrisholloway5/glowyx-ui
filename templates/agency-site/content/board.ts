/** The drawing board on the page of services, and of each service whose file says `maker: yes`. It runs in the browser. */
export const board = {
  title: "Draw yours, roughly",
  description:
    "Two measurements are enough for a first idea. Take a rod, or a string and a ruler. We come with the rod ourselves, later.",
  height: "From floor to floor",
  room: "Room along the wall",
  /** What stands there at first, in centimetres. */
  start: { height: 273, room: 460 },
  /** Beside the figure in the drawing. */
  tall: "1.70 m",
  steps: "Steps",
  step: "One step",
  length: "It needs",
  stride: "Two steps up and one ahead",
  /** Whether it can run straight, with what is left or missing. */
  fits: (left: string) => `It runs straight, and ${left} stay free at its foot.`,
  turns: (missing: string) =>
    `It is ${missing} longer than your room, so it has to turn. Most of ours do.`,
  take: "Take it along to a talk",
  /** Where the browser runs no scripts, and the drawing stays as it is. */
  noScript: "An example: a storey of 2.73 m, with 4.60 m of room.",
};
