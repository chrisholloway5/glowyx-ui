/** What is known of somebody. There is no field for what is left out: ask only for what your app does something with. */
export interface Profile {
  /** The address of the picture. `null` shows the initials. */
  picture: string | null;
  name: string;
  /** What the app and its mails call them. */
  nickname?: string | undefined;
  /** The last part of the address of their page. */
  handle?: string | undefined;
  job?: string | undefined;
  about?: string | undefined;
  links?: readonly string[] | undefined;
}

export const text = {
  title: "What others see of you",
  description: "Everybody in Harbour Studio sees this, and so do guests on the plans you share.",
};

export const profile: Required<Profile> = {
  picture: null,
  name: "Ada Berg",
  nickname: "Ada",
  handle: "ada",
  job: "Runs the studio",
  about: "Plans festivals, and the odd wedding. Ask me about halls in the north of England.",
  links: ["ada-berg.example", "harbour-studio.example/workshops"],
};

/** When it was last changed, and by whom if that was somebody else, such as an admin. */
export const changed: { at: string; by?: string } | null = { at: "2026-03-03T09:12:00Z" };

/** What stands before the short name in the address of the page. */
export const site = "tolmere.example/@";

/** The most that fits on the card. Ask for the same on your server. */
export const maxAbout = 160;
export const maxLinks = 4;

/** The language of the dates, and whose clock they go by. */
export const locale = "en-US";
export const timeZone = "Europe/London";

/** The words of its controls. */
export const labels = {
  picture: "Picture",
  name: "Full name",
  noName: "Enter your name.",
  nickname: "What should we call you?",
  nicknameHint: "We greet you with it, here and in our emails.",
  handle: "Short name",
  handleHint: "People find you by it, and it is the address of your page.",
  /** While somebody waits for the answer, for a screen reader. */
  checking: "Looking whether it is free",
  free: (handle: string, old: string) =>
    `@${handle} is free. Links to @${old} go on working for 90 days.`,
  taken: (handle: string) => `@${handle} is taken. Try another one.`,
  /** When no answer came. */
  unchecked: "We couldn’t look whether it is free. You will know once you save.",
  handleShape: "Take 2 to 30 small letters, digits or hyphens.",
  /** `when` is a day, such as "July 2, 2026". */
  handleRests: (when: string) => `You changed it not long ago. You can again from ${when}.`,
  job: "What you do",
  about: "About you",
  aboutLeft: (left: number) =>
    left >= 0
      ? `${left === 1 ? "1 character" : `${left} characters`} left`
      : `${left === -1 ? "1 character" : `${-left} characters`} too many`,
  aboutLimit: (max: number) => `Up to ${max} characters`,
  tooLong: (over: number) =>
    `Shorten it by ${over === 1 ? "1 character" : `${over} characters`}. Nothing was cut off.`,
  links: "Links",
  link: "Link",
  addLink: "Add a link",
  noLinks: "No links yet.",
  linkShape: "Enter an address, such as harbour-studio.example.",
  /** The card beside the fields. */
  preview: "How others see you",
  previewNoName: "Your name",
  /** Above the fields, when some of them come from the company. `ask` is whom to write to. */
  managed: (by: string, ask: string | undefined) =>
    `Some of this comes from ${by} and can’t be changed here.${ask ? ` ${ask} can change it for you.` : ""}`,
  /** Under each such field. */
  managedField: (by: string) => `Set by ${by}`,
  changed: (when: string, by: string | undefined) => `Last changed ${when}${by ? ` by ${by}` : ""}`,
  you: "you",
  save: "Save",
  saved: "Saved",
  /** In place of it, as long as no `onSave` is given. */
  sample: "This is a sample: nothing was saved.",
  nothing: "Nothing has changed",
  failed: "That wasn’t saved. Check your connection and try again. What you typed is still here.",
  wait: "That wasn’t saved. Wait a moment and try again.",
  invalid: "Some fields need a look",
  /** What a screen reader hears before an error, since it can't see the sign. */
  error: "Error:",
  changedElsewhere: "This was changed elsewhere while you were typing.",
  takeOver: "Show the new values",
  leaveTitle: "Leave without saving?",
  leaveText: "What you changed in your profile will be lost.",
  stay: "Keep editing",
  leave: "Leave",
  /** The words of the picture's buttons and of the window in which it is cut. */
  upload: {
    choose: "Choose a picture",
    crop: "Crop",
    remove: "Remove",
    undo: "Undo removing",
    cropTitle: "Crop the picture",
    cropDescription: "Move it under the frame, and zoom until it fits.",
    save: "Use picture",
    cancel: "Cancel",
    close: "Close",
    chosen: "Picture chosen. Others see it once you save.",
    removed: "Picture removed. Others see your initials once you save.",
    tooLarge: (limit: string) => `This file is too large. Choose one of up to ${limit}.`,
    wrongType: (types: readonly string[]) => `Choose a picture as ${types.join(", ")}.`,
    empty: "This file is empty. Choose another one.",
    unreadable: "This file can’t be read as a picture. Choose another one.",
  },
  /** The words of the list of links. */
  repeater: {
    remove: (item: string) => `Remove ${item}`,
    removed: (item: string) => `${item} removed`,
    undo: "Undo",
    returned: (item: string) => `${item} is back`,
    added: (item: string) => `${item} added`,
    atMost: (max: number) => `${max} at most`,
  },
};
