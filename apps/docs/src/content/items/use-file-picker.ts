import type { UseFilePickerOptions, UseFilePickerReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseFilePickerOptions> = {
  accept: {
    type: "string",
    description:
      'A hint for the dialog, such as "image/*,.pdf". People can still choose anything, so check the answer with checkFiles.',
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Let people choose more than one file.",
  },
  directory: {
    type: "boolean",
    default: "false",
    description:
      "Ask for a whole folder instead of single files. Each file then has its webkitRelativePath.",
  },
  capture: {
    type: '"user" | "environment"',
    description: 'Opens the camera or the microphone at once, "user" for the front one.',
  },
  onFiles: {
    type: "(files: File[]) => void",
    description: "Called with the files that were chosen.",
  },
  onCancel: {
    type: "() => void",
    description: "Called when the dialog was closed without a choice, or with an empty folder.",
  },
};

const rows: PropDocs<UseFilePickerReturn> = {
  open: {
    type: "(overrides?: Partial<UseFilePickerOptions>) => Promise<File[]>",
    description:
      "Opens the dialog and resolves to the files that were chosen, or to an empty list when the dialog was closed, when a second press came, or when the component is gone. Call it in the press itself.",
  },
};

export default {
  kind: "hook",
  id: "use-file-picker",
  title: "useFilePicker",
  description: "Opens the system's file dialog from a button, without an input of your own.",
  category: "hooks",
  keywords: [
    "file picker",
    "open file dialog",
    "choose file",
    "file input",
    "upload button",
    "choose photo",
    "showOpenFilePicker",
  ],
  imports: ["Button", "useFilePicker"],
  usage: `export function AttachButton() {
  const { open } = useFilePicker({
    accept: "image/*",
    onFiles: ([photo]) => alert(photo.name),
  });

  return <Button onClick={() => open()}>Choose a photo</Button>;
}`,
  clientUsage: true,
  examples: ["use-file-picker-basic", "use-file-picker-await", "use-file-picker-folder"],
  exampleTitles: {
    "use-file-picker-basic": "An entry of a menu",
    "use-file-picker-await": "A photo asked for in a handler",
    "use-file-picker-folder": "All the files of a folder",
  },
  notes: [
    {
      id: "in-the-press",
      title: "Open it in the press itself",
      text: "Browsers open the dialog only as the answer to a press, and after an `await` they refuse it without a word. Call `open()` in the handler itself; in development the hook warns when there was no press.",
      code: "// Wrong: the press is over by then, and no dialog opens\nonClick={async () => {\n  await save();\n  open();\n}}\n\n// Right\nonClick={() => open()}",
    },
    {
      id: "accept-is-a-hint",
      title: "accept only filters the dialog",
      text: "People can still choose “All files”, and a folder ignores it. `checkFiles` from file-rules says what doesn't fit, so check the answer before you use it.",
      code: 'const [file] = await open();\nif (!file) return;\nconst { refused } = checkFiles([file], { accept: "image/*", maxSize: 5_000_000 });\nif (refused.length > 0) say(refused[0].problem);',
    },
    {
      id: "several",
      title: "Several presses",
      text: "A second press drops the first: its `open` resolves to an empty list and says nothing. What the dialog may show is read when it opens, so changing the options meanwhile does not change it. `onFiles` and `onCancel` are always those of the last render. Chrome before 113 doesn't tell when the dialog is closed: there `open` waits until the next press.",
    },
    {
      id: "when-an-input-is-better",
      title: "When an input of your own is better",
      text: "In a form, or with a list, progress and dropping, use File Upload. For a field with a name, an ordinary file input is best. This hook is for a button, a menu entry or a shortcut.",
    },
  ],
  signature: "useFilePicker(options?: UseFilePickerOptions): UseFilePickerReturn",
  parameters: {
    "options.accept": options.accept,
    "options.multiple": options.multiple,
    "options.directory": options.directory,
    "options.capture": options.capture,
    "options.onFiles": options.onFiles,
    "options.onCancel": options.onCancel,
  },
  returns: {
    type: "UseFilePickerReturn",
    description: "The function that opens the dialog. It is the same in every render.",
    rows,
  },
  accessibility:
    'Give the button a name that says what it is for, such as "Choose a photo". The browser brings the focus back to it when the dialog is closed.',
} as const satisfies Item;
