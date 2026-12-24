import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-object-url",
  title: "useObjectUrl",
  description: "Gives a chosen file an address to show it by, and frees it when it is done with.",
  category: "hooks",
  keywords: ["file preview", "createObjectURL", "blob url", "image preview", "upload", "download"],
  imports: ["useObjectUrl"],
  usage:
    'export function Preview({ picture }: { picture: File | string | null }) {\n  const url = useObjectUrl(picture);\n\n  return url ? <img src={url} alt="Preview of your picture" /> : <p>No picture yet.</p>;\n}',
  clientUsage: true,
  examples: [
    "use-object-url-basic",
    "use-object-url-saved",
    "use-object-url-list",
    "use-object-url-download",
  ],
  exampleTitles: {
    "use-object-url-basic": "Preview of a chosen picture",
    "use-object-url-saved": "A file or a saved address",
    "use-object-url-list": "Several files",
    "use-object-url-download": "A file to download",
  },
  notes: [
    {
      id: "own-blob",
      title: "A Blob of your own",
      text: "The address belongs to the object, not to what is in it. Make a Blob in `useMemo`, in state or in an event. One made while rendering is a new one in each render, so React stops with “Too many re-renders” or “Maximum update depth exceeded”.",
      code: 'const blob = useMemo(() => new Blob([text], { type: "text/plain" }), [text]);\nconst url = useObjectUrl(blob);',
    },
    {
      id: "how-long",
      title: "How long the address works",
      text: "Until the file changes or the component goes, and only in this browser. Send the file itself to your server, never the address. Keep a download link in the page until the file is saved: if a press on it closes the dialog it is in, call `useObjectUrl` in the component around the dialog.",
    },
    {
      id: "unknown-files",
      title: "Files from strangers",
      text: "An address made here counts as a page of your own site. In an `img`, `video` or `audio` a file can't do harm. An HTML or SVG file that is opened in a tab or an `iframe` can run its scripts as your site, so offer such a file with `download` only.",
    },
    {
      id: "content-security-policy",
      title: "With a content security policy",
      text: "The addresses begin with `blob:`. Allow it where you use them, for instance `img-src 'self' blob:`, or the browser shows a broken picture.",
    },
    {
      id: "in-tests",
      title: "In your tests",
      text: "jsdom can't make addresses for files. Stand in for the two functions, or the component throws as soon as it gets a file.",
      code: 'URL.createObjectURL = () => "blob:test";\nURL.revokeObjectURL = () => {};',
    },
  ],
  signature: "useObjectUrl(source: Blob | string | null | undefined): string | undefined",
  parameters: {
    source: {
      type: "Blob | string | null | undefined",
      description:
        "The file, which is a Blob too. A string is taken for an address and comes back as it is. The same file given again keeps its address.",
    },
  },
  returns: {
    type: "string | undefined",
    description:
      "The address for `src` or `href`. `undefined` without a file, on the server and in the first render with a file; the address follows before the browser paints.",
  },
  accessibility:
    "None of its own. A file's name seldom says what is in a picture: ask for a description, or say what the picture is for in `alt`.",
} as const satisfies Item;
