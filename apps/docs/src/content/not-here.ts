/**
 * What people look for and the library may not have. Search shows the note only while none of our
 * names fits what was typed, so it goes by itself on the day the piece comes. Plain data, for the
 * browser too.
 */
export interface NotHere {
  /** What people type, in lower case. */
  names: readonly string[];
  /** What to take in the meantime. */
  note: string;
  /** The id of a component. */
  to: string;
  title: string;
}

export const notHere: readonly NotHere[] = [
  {
    names: ["date picker", "date range", "calendar", "time picker"],
    note: "There’s no date picker or calendar yet. An Input with type=“date” opens the browser’s own.",
    to: "input",
    title: "Input",
  },
  {
    names: ["file upload", "upload", "dropzone"],
    note: "There’s no upload area yet. An Input with type=“file” opens the browser’s own picker.",
    to: "input",
    title: "Input",
  },
  {
    names: ["tags input", "tag input", "chips input"],
    note: "There’s no field for tags of your own yet. A Combobox with multiple takes several from a list.",
    to: "combobox",
    title: "Combobox",
  },
  {
    names: ["sidebar", "navigation menu", "navbar", "menubar"],
    note: "There’s no navigation bar yet. A Drawer can hold a phone menu, and a Collapsible can fold a group of links.",
    to: "drawer",
    title: "Drawer",
  },
  {
    names: [
      "one time code",
      "one time password",
      "otp",
      "input otp",
      "pin input",
      "verification code",
    ],
    note: "There’s no field for one-time codes yet. An Input with autocomplete=“one-time-code” lets a phone fill the code in.",
    to: "input",
    title: "Input",
  },
  {
    names: ["rating", "star rating"],
    note: "There’s no star rating yet. A Radio Group takes one answer out of five, and works with a keyboard.",
    to: "radio-group",
    title: "Radio Group",
  },
  {
    names: ["tree view", "treeview", "file tree"],
    note: "There’s no tree yet. Collapsibles inside one another fold a small one, without a tree’s arrow keys.",
    to: "collapsible",
    title: "Collapsible",
  },
  {
    names: ["wizard", "multi step form", "step indicator"],
    note: "There are no steps yet. A Progress bar labelled “Step 2 of 4” says how far someone has come.",
    to: "progress",
    title: "Progress",
  },
  {
    names: ["image slider", "image carousel", "carousel", "slideshow"],
    note: "There’s no carousel yet. A Scroll Area holds a row of pictures that people scroll themselves.",
    to: "scroll-area",
    title: "Scroll Area",
  },
  {
    names: ["rich text editor", "text editor", "wysiwyg", "markdown editor"],
    note: "There’s no editor for formatted text yet. A Textarea takes plain text, and grows with it.",
    to: "textarea",
    title: "Textarea",
  },
];
