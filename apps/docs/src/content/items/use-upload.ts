import type { UseUploadOptions, UseUploadReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseUploadOptions> = {
  begin: {
    type: "(file, { signal, id? }) => Promise<{ id: string; have?: number[] }>",
    description: "Opens an upload, or finds the one that id names.",
  },
  send: {
    type: "({ id, piece, index, signal, onProgress }) => Promise<{ tag?: string } | void>",
    description: "Sends one piece. onProgress takes 0 to 100. Reject when it wasn't taken.",
  },
  finish: {
    type: "({ id, tags, signal }) => Promise<unknown>",
    description:
      "Puts the pieces together. tags has one place for each, empty for those that were there already and unknown to this page.",
  },
  pieceSize: {
    type: "number",
    default: "8 MB",
    description: "The bytes of one piece. An upload that goes on keeps the size it began with.",
  },
  atOnce: {
    type: "number",
    default: "3",
    description: "How many pieces go at a time. Files go one after the other.",
  },
  tries: {
    type: "number",
    default: "4",
    description: "How many more times to try a piece, or begin and finish.",
  },
  shouldRetry: {
    type: "(error, tried) => boolean | number",
    default: "every error but an AbortError",
    description:
      "Whether to try again after this error. Say false for what can't get better, such as a file that is too large, and a number for the milliseconds that the server asks you to wait.",
  },
  rememberKey: {
    type: "string",
    description: "Where the ids of unfinished uploads are stored in this browser.",
  },
};

const rows: PropDocs<UseUploadReturn> = {
  upload: {
    type: "(file: File) => void",
    description: "Takes a file. One that is on its way already isn't taken twice.",
  },
  files: {
    type: '{ id, file: { name, size }, status: "idle" | "loading" | "success" | "error", paused, progress, speed?, left?, error? }[]',
    description:
      "Each file. progress is 0 to 100 and never goes back; speed is bytes a second, left is seconds.",
  },
  pause: {
    type: "(id?) => void",
    description: "Pauses one upload, or all.",
  },
  resume: {
    type: "(id?, file?) => void",
    description:
      "Goes on with one, or all that were paused or failed. file reads the same file anew; hand another one to upload.",
  },
  cancel: {
    type: "(id?) => void",
    description: "Takes one out, or all, and forgets where it was. Tell your server yourself.",
  },
};

export default {
  kind: "hook",
  id: "use-upload",
  title: "useUpload",
  description: "Sends large files in pieces, with pause, progress and going on after a cut.",
  category: "hooks",
  keywords: [
    "chunked upload",
    "resumable upload",
    "multipart upload",
    "large files",
    "upload progress",
    "pause upload",
  ],
  imports: ["sendWithProgress", "useUpload"],
  usage:
    'export function Films() {\n  const { upload, files } = useUpload({\n    begin: async (file, { signal, id }) => {\n      const answer = await fetch("/api/uploads", {\n        method: "POST",\n        body: JSON.stringify({ name: file.name, size: file.size, id }),\n        signal,\n      });\n      if (!answer.ok) throw new Error("The upload could not be opened");\n      return answer.json();\n    },\n    send: async ({ id, index, piece, signal, onProgress }) => {\n      const { status } = await sendWithProgress("/api/uploads/" + id + "/" + index, piece, {\n        method: "PUT",\n        signal,\n        onProgress,\n      });\n      if (status >= 300) throw new Error("The piece was not taken");\n    },\n    finish: async ({ id, signal }) => {\n      const answer = await fetch("/api/uploads/" + id, { method: "POST", signal });\n      if (!answer.ok) throw new Error("The file could not be put together");\n    },\n  });\n\n  return (\n    <>\n      <input\n        type="file"\n        aria-label="Film"\n        onChange={(event) => {\n          const file = event.target.files?.[0];\n          if (file) upload(file);\n          event.target.value = "";\n        }}\n      />\n      <p>{files.map((one) => one.file.name + ": " + Math.round(one.progress) + " %").join(", ")}</p>\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["use-upload-basic", "use-upload-resume"],
  exampleTitles: { "use-upload-resume": "Pause, a cut and going on" },
  notes: [
    {
      id: "server",
      title: "What your server does",
      text: "begin opens an upload and gives its id, or finds the one that id names and lists its pieces in have. When it no longer knows that id it opens a new one: an error would come back at each try. send stores one piece, and must do no harm when the same piece comes twice. finish puts them together, and may be called again after a failure.",
    },
    {
      id: "reload",
      title: "After a new load",
      text: "A page can't keep a file. With rememberKey the id is stored, and when the person chooses the same file again (same name, size and date) begin gets that id and the upload goes on. A file that was changed since begins anew. Until an upload has ended or was cancelled, its id, its tags and the file's name stay in this browser: put the account into the key where several people share one, and no signed address into the id.",
    },
    {
      id: "offline",
      title: "Without a network",
      text: "It waits while the browser says that it is offline, and that uses up no try.",
    },
    {
      id: "choose",
      title: "Choosing files",
      text: "The hook chooses none. Take File Upload, useFileDrop or an input of your own.",
    },
  ],
  signature: "useUpload(options: UseUploadOptions): UseUploadReturn",
  parameters: {
    "options.begin": options.begin,
    "options.send": options.send,
    "options.finish": options.finish,
    "options.pieceSize": options.pieceSize,
    "options.atOnce": options.atOnce,
    "options.tries": options.tries,
    "options.shouldRetry": options.shouldRetry,
    "options.rememberKey": options.rememberKey,
  },
  returns: {
    type: "UseUploadReturn",
    description: "The files and what steers them.",
    rows,
  },
  accessibility:
    "The hook draws nothing. Show each file with Progress and its name, say in a live region when one has arrived or failed, and keep the Pause button in place when it turns into Go on.",
} as const satisfies Item;
