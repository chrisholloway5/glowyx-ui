import type {
  FileUploadDropzoneOwnProps,
  FileUploadItemActionsOwnProps,
  FileUploadItemOwnProps,
  FileUploadLabels,
  FileUploadListOwnProps,
  FileUploadOwnProps,
  FileUploadTriggerOwnProps,
  UploadFile,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<FileUploadOwnProps> = {
  value: { type: "UploadFile[]", description: "The files, when you control them." },
  defaultValue: {
    type: "UploadFile[]",
    default: "[]",
    description: "The files at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: UploadFile[], details: { reason }) => void",
    description:
      'Runs with all the files whenever one comes, goes, or gets on with its upload. reason is "add", "remove", "clear", "retry" or "upload".',
  },
  onFilesAdded: {
    type: "(files: UploadFile[]) => void",
    description: "Runs with the files that were taken.",
  },
  onFilesRefused: {
    type: "(refused: { file, problem }[]) => void",
    description:
      'Runs with the files that were not taken. problem is "type", "too-large", "too-small", "too-many", "duplicate" or "folder". They are shown and said aloud without it.',
  },
  upload: {
    type: "({ file, signal, onProgress }) => Promise<unknown>",
    description:
      "Uploads one file as soon as it is chosen. When its promise resolves the file is done, and a text it resolves to is what the form sends. When it rejects, the file can be tried again. Without upload the files themselves are sent with the form.",
  },
  concurrency: {
    type: "number",
    default: "3",
    description: "How many are uploaded at the same time.",
  },
  accept: {
    type: "string",
    description:
      'What an input\'s accept holds, such as "image/*,.pdf". Dropped and pasted files are held to it too.',
  },
  maxSize: {
    type: "number",
    description: "The most bytes that one file may have: 10_000_000 is 10 MB.",
  },
  minSize: {
    type: "number",
    default: "1",
    description: "The fewest bytes. The default refuses empty files.",
  },
  maxFiles: {
    type: "number",
    description:
      "The most files there may be. With 1, the next file takes the place of the last one.",
  },
  multiple: {
    type: "boolean",
    description: "Takes several files. Default: true with a maxFiles over 1 or a directory.",
  },
  directory: {
    type: "boolean",
    default: "false",
    description: "Chooses whole folders, and takes the files in a dropped one.",
  },
  capture: {
    type: 'boolean | "user" | "environment"',
    description:
      "Opens a phone's camera in place of its files: the front one, or the one on the back.",
  },
  name: {
    type: "string",
    description:
      "The name in the form's data, which has one entry for each file. The name of a Field comes first.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "The form isn't sent without a file.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the button, the dropzone and the list out of use.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks it as wrong. A Field does that by itself.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The size of all parts." },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "How sizes and percentages are written.",
  },
  labels: {
    type: "Partial<FileUploadLabels>",
    description: "The words, for another language. See the table below.",
  },
  children: {
    type: "ReactNode",
    default: "a dropzone and a list",
    description: "The parts, in your order.",
  },
};

const fileRows: PropDocs<UploadFile> = {
  id: {
    type: "string",
    description: "Tells the files apart. Chosen ones get one by themselves. Required.",
  },
  file: {
    type: "File",
    description: "What was chosen. One without it stands for a file that is on the server already.",
  },
  name: { type: "string", description: "The name with its ending. Required." },
  size: { type: "number", description: "In bytes." },
  type: { type: "string", description: "The MIME type. Without it the ending tells the kind." },
  url: {
    type: "string",
    description: "Where a file on the server can be opened. It opens in another tab.",
  },
  preview: {
    type: "string",
    description:
      "The address of a small picture of a file on the server. Default: url, if the file is a picture.",
  },
  status: {
    type: '"ready" | "uploading" | "done" | "error"',
    default: '"ready"',
    description: "With upload, ready waits for its turn. Without it, there is nothing to wait for.",
  },
  progress: {
    type: "number | null",
    description: "From 0 to 100 while it is uploaded, or null when nobody knows.",
  },
  error: { type: "string", description: "Why the upload failed." },
  value: {
    type: "string",
    description:
      "What the form sends in place of the file: the text that upload gave. For a file on the server it is the id when left out.",
  },
};

const labelRows: PropDocs<FileUploadLabels> = {
  choose: {
    type: "(many: boolean) => string",
    default: '"Choose files", "Choose a file"',
    description: "The button.",
  },
  replace: {
    type: "string",
    default: '"Replace"',
    description: "The button once the only file is there.",
  },
  drop: {
    type: "(many: boolean) => string",
    default: '"Drop files here"',
    description: "The line in the dropzone. A phone, where nobody can drop, doesn't show it.",
  },
  release: {
    type: "(many: boolean) => string",
    default: '"Let go to add them"',
    description: "The same line while files are held above it.",
  },
  wrongType: {
    type: "string",
    default: '"This type of file can\'t be added here"',
    description: "The same line while files are held above it that don't fit.",
  },
  rules: {
    type: "({ kinds, types, minSize, maxSize, maxFiles }) => string",
    default: '"PDF or images, up to 10 MB each, 5 files at most"',
    description:
      "What is allowed, written from accept, minSize, maxSize and maxFiles. An empty text shows none.",
  },
  refused: {
    type: "(name, problem, rules) => string",
    default: '"Film.mov is too large. The limit is 10 MB."',
    description: "Why a file wasn't taken.",
  },
  moreRefused: {
    type: "(count: number) => string",
    default: '"7 more files were not added."',
    description: "Stands after the first refused files when there are more than four.",
  },
  added: {
    type: "(names: string[]) => string",
    default: '"Lease.pdf added", "3 files added"',
    description: "Said when files were added.",
  },
  removed: {
    type: "(name: string) => string",
    default: '"Lease.pdf removed"',
    description: "Said when a file was removed.",
  },
  cleared: {
    type: "string",
    default: '"All files removed"',
    description: "Said when all were removed.",
  },
  list: { type: "string", default: '"Files"', description: "The name of the list." },
  waiting: {
    type: "string",
    default: '"Waiting"',
    description: "Stands beside a file that waits for its turn.",
  },
  cancel: {
    type: "(name: string) => string",
    default: '"Cancel the upload of Lease.pdf"',
    description: "The name of the cross while its file is uploaded.",
  },
  clear: { type: "string", default: '"Remove all"', description: "FileUploadClear." },
  unfinished: {
    type: "string",
    default: '"Wait until all files are uploaded."',
    description: "Why the form can't be sent while files are on their way.",
  },
  incomplete: {
    type: "string",
    default: '"Some files were not uploaded. Try again or remove them."',
    description: "Why the form can't be sent after an upload failed.",
  },
  item: {
    type: "Partial<FileItemLabels>",
    default: "{}",
    description: "The words of each file in the list, as File Item has them.",
  },
};

const dropzoneRows: PropDocs<FileUploadDropzoneOwnProps> = {
  variant: {
    type: '"area" | "compact" | "page"',
    default: '"area"',
    description:
      "A tall area, one compact row, or page: nothing until files are held above the window, and then all of it takes them.",
  },
  children: {
    type: "ReactNode",
    description:
      "What stands in it, in place of the icon, the words, the button and the rules. Put a FileUploadTrigger in it.",
  },
};

const triggerRows: PropDocs<FileUploadTriggerOwnProps> = {
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive" | "link"',
    default: '"outline"',
    description: 'How much the button stands out. "ghost" is the default of FileUploadClear.',
  },
};

const listRows: PropDocs<FileUploadListOwnProps> = {
  layout: {
    type: '"list" | "grid"',
    default: '"list"',
    description: "Rows, or tiles with a picture above the name.",
  },
  children: {
    type: "(file: UploadFile) => ReactNode",
    description: "Draws one file: return a FileUploadItem.",
  },
};

const itemRows: PropDocs<FileUploadItemOwnProps> = {
  file: { type: "UploadFile", description: "The file, as FileUploadList hands it over. Required." },
  children: {
    type: "ReactNode",
    description:
      "A layout of your own, from FileUploadItemPreview, FileUploadItemProgress, FileUploadItemActions and whatever you like.",
  },
};

const actionRows: PropDocs<FileUploadItemActionsOwnProps> = {
  children: {
    type: "ReactNode",
    description: "Buttons of your own, before those to try again and to remove.",
  },
};

export default {
  kind: "component",
  id: "file-upload",
  title: "File Upload",
  description:
    "Chooses files by button, drop or paste, checks them and shows how each upload goes.",
  category: "forms",
  keywords: ["upload", "dropzone", "drag and drop", "file input", "attachments", "photos", "paste"],
  imports: ["Field", "FieldLabel", "FileUpload"],
  usage:
    'export function Receipts() {\n  return (\n    <Field name="receipts">\n      <FieldLabel>Receipts</FieldLabel>\n      <FileUpload accept=".pdf,image/*" maxSize={10_000_000} maxFiles={5} />\n    </Field>\n  );\n}',
  examples: [
    "file-upload-basic",
    "file-upload-progress",
    "file-upload-images",
    "file-upload-one-document",
    "file-upload-button",
    "file-upload-anywhere",
  ],
  exampleTitles: {
    "file-upload-progress": "Uploading at once",
    "file-upload-images": "Pictures in a grid",
    "file-upload-one-document": "One file that can be replaced",
    "file-upload-button": "Only a button",
    "file-upload-anywhere": "Drop anywhere on the page",
  },
  notes: [
    {
      id: "form",
      title: "Sent with the form",
      text: "Without `upload` the files go with the form, each under the `name`: exactly those in the list, also after one was removed. Files that were on the server already send their `value` or `id` as text, so your server knows which ones stay. The `validate` of the Field and `onFormSubmit` get only the names, as one text with commas: take the files from the form's data.",
      code: 'const entries = formData.getAll("receipts");\nconst added = entries.filter((entry) => entry instanceof File);\nconst kept = entries.filter((entry) => typeof entry === "string");',
    },
    {
      id: "upload",
      title: "Uploaded at once",
      text: "`upload` gets one file and returns a promise. Hand `signal` on, so that the cross stops the request. `fetch` can't tell how much has been sent: for a bar that fills, use XMLHttpRequest as here. The text you resolve with is what the form sends, and until every file is there the form isn't sent.",
      code: 'function upload({ file, signal, onProgress }: FileUploadTask) {\n  return new Promise<string>((resolve, reject) => {\n    const request = new XMLHttpRequest();\n    request.upload.onprogress = ({ loaded, total }) => onProgress((loaded / total) * 100);\n    request.onload = () =>\n      request.status < 300 ? resolve(request.responseText) : reject(new Error("The server refused it."));\n    request.onerror = () => reject(new Error("The connection was lost."));\n    signal.addEventListener("abort", () => request.abort());\n    request.open("POST", "/api/files");\n    request.send(file);\n  });\n}',
    },
    {
      id: "errors",
      title: "When an upload fails",
      text: 'The message of an `Error` that you throw stands beside the file. The browser\'s own errors, such as "Failed to fetch", are for developers: they show `labels.item.failed` in its place.',
    },
    {
      id: "check",
      title: "Check again on the server",
      text: "The rules look at names, types and sizes, not at what is in a file, and a request doesn't have to come from your form.",
    },
    {
      id: "unreadable",
      title: "Pictures that can't be shown",
      text: "Most browsers can't draw HEIC photos from a phone. Such a file, and a broken one, has the icon of its kind in place of the picture, and is sent like any other.",
    },
  ],
  size: {
    limit: 7600,
    why: "It is ten parts, the queue of uploads, the link to the form, and a sentence for all that can be wrong with a file.",
  },
  props: [
    { component: "FileUpload", rows: props, inherits: renderNote("div") },
    { component: "UploadFile", rows: fileRows },
    { component: "FileUpload labels", rows: labelRows },
    { component: "FileUploadDropzone", rows: dropzoneRows, inherits: renderNote("div") },
    {
      component: "FileUploadTrigger and FileUploadClear",
      rows: triggerRows,
      inherits: {
        text: "Every other prop is one of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    { component: "FileUploadList", rows: listRows },
    {
      component: "FileUploadItem",
      rows: itemRows,
      inherits: {
        text: "Without children, it also takes variant, detail and actions of",
        label: "File Item",
        href: "/docs/components/file-item/",
      },
    },
    { component: "FileUploadItemActions", rows: actionRows, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      dropzone: ["area", "compact", "none"],
      size: ["sm", "md", "lg"],
      layout: ["list", "grid"],
      state: ["empty", "invalid", "ready", "uploading", "done", "error", "disabled"],
    },
    except: [
      {
        when: { state: ["empty", "invalid"], layout: ["grid"] },
        why: "Without files there is nothing to lay out.",
      },
      {
        when: { state: ["invalid"], dropzone: ["none"] },
        why: "A button alone doesn't change. The message of the Field says what is wrong.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes to the button, then to each file that can be opened and its buttons.",
    },
    { keys: "Enter or Space", action: "Opens the browser's dialog, or presses the button." },
    {
      keys: "Ctrl+V or ⌘V",
      action:
        "Adds copied files or a copied picture, while the focus is in it or with a page dropzone.",
    },
  ],
  accessibility:
    "A real button opens the dialog. The dropzone is an extra for the pointer and no stop of its own. All of it is a group with the name of its FieldLabel, or the aria-label you give it. The button is described by the rules, so they are heard before choosing. What was added, refused, uploaded or failed is said once, and progress isn't read out step by step. When a file is removed, the focus goes to the next one, and at last to the button. A form that lacks a file moves the focus to the button.",
  motion:
    "The dropzone changes its colours in 150 ms. A bar without a number runs along its file, and with reduced motion it stands there in stripes.",
  variables: [
    {
      name: "--glowyx-file-upload-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the area for files, and of each file below it.",
      part: ["file-upload-dropzone", "file-upload-item"],
    },
    {
      name: "--glowyx-file-upload-pad",
      default: "1.5rem",
      description: "The space inside the area for files.",
      part: "file-upload-dropzone",
    },
    {
      name: "--glowyx-file-upload-gap",
      default: "0.5rem",
      description: "The space between two files.",
      part: "file-upload-list",
    },
  ],
} as const satisfies Item;
