"use client";

import {
  Button,
  ShortcutsHelp,
  ShortcutsHelpContent,
  type ShortcutsHelpGroup,
  ShortcutsHelpTrigger,
} from "glowyx-ui";

/** A group from lines such as ["Bold", "mod+b"]. */
const group = (title: string, lines: [label: string, ...keys: string[]][]): ShortcutsHelpGroup => ({
  title,
  items: lines.map(([label, ...keys]) => ({ label, keys })),
});

const groups = [
  group("Text", [
    ["Bold", "mod+b"],
    ["Italic", "mod+i"],
    ["Underline", "mod+u"],
    ["Strike through", "mod+shift+x"],
    ["Code", "mod+e"],
    ["Link", "mod+k"],
    ["Remove the formatting", "mod+\\"],
  ]),
  group("Paragraphs", [
    ["Large heading", "mod+alt+1"],
    ["Middle heading", "mod+alt+2"],
    ["Small heading", "mod+alt+3"],
    ["Plain text", "mod+alt+0"],
    ["List with dots", "mod+shift+8"],
    ["List with numbers", "mod+shift+7"],
    ["Quotation", "mod+shift+."],
    ["Indent", "tab"],
    ["Outdent", "shift+tab"],
  ]),
  group("Moving about", [
    ["Start of the document", "mod+home"],
    ["End of the document", "mod+end"],
    ["Next heading", "alt+down"],
    ["Previous heading", "alt+up"],
    ["Outline", "mod+shift+o"],
  ]),
  group("Document", [
    ["Undo", "mod+z"],
    ["Redo", "mod+shift+z", "mod+y"],
    ["Find", "mod+f"],
    ["Find the next one", "f3", "mod+g"],
    ["Replace", "mod+h"],
    ["Print", "mod+p"],
    ["Add a comment", "mod+alt+m"],
    ["Earlier versions", "mod+alt+shift+h"],
  ]),
];

export default function ShortcutsHelpSearch() {
  return (
    <ShortcutsHelp hotkey="mod+/">
      <ShortcutsHelpTrigger showOnTouch render={<Button variant="outline" />}>
        Shortcuts of the editor
      </ShortcutsHelpTrigger>
      <ShortcutsHelpContent title="Shortcuts of the editor" size="sm" groups={groups} />
    </ShortcutsHelp>
  );
}
