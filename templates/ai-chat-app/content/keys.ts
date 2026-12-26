/** The keys that work in a conversation. The page of settings lists them. */
export const keys = {
  /** `mod` is Ctrl, and Command on a Mac. */
  register: "mod+.",
  before: "alt+up",
  after: "alt+down",
};

/** What each one does, for the list. */
export const keyList: { keys: string; does: string }[] = [
  { keys: keys.register, does: "Close all answers into the register, and open them again" },
  { keys: keys.before, does: "Go to the question before" },
  { keys: keys.after, does: "Go to the next question" },
  { keys: "mod+b", does: "Hide the list of conversations, and bring it back" },
  { keys: "mod+z", does: "Bring back what was deleted last, while its message shows" },
];
