/** What the stand-in can do wrong, for the list in the settings and for `?pretend=` in an address. */
export const mishaps = {
  fails: "The server gives an error",
  limit: "Too many questions, wait a while",
  breaks: "The connection breaks in the middle",
  refuses: "It doesn't want to answer",
  cut: "The answer gets too long and is cut",
  slow: "It takes its time",
} as const;
