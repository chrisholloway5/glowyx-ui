import type { UseDownloadReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseDownloadReturn> = {
  download: {
    type: '(request: string | Request | (({ signal }) => Promise<Response>), { name?, as?: "ask" | "downloads" }) => Promise<void>',
    description:
      "Fetches and saves. Resolves when that has ended, well or not: status says which. While one is on its way, another call gets the same promise. A function hands signal to fetch, so that stop ends the request.",
  },
  stop: {
    type: "() => void",
    description: "Ends it, and leaves no file behind.",
  },
  status: {
    type: '"idle" | "loading" | "success" | "error"',
    description: "idle also after stop.",
  },
  loaded: {
    type: "number",
    description: "The bytes that have come.",
  },
  total: {
    type: "number",
    description: "The bytes of the file, when the answer says so.",
  },
  progress: {
    type: "number",
    description: "0 to 100, when total is known.",
  },
  speed: {
    type: "number",
    description: "Bytes a second, while it comes.",
  },
  error: {
    type: "unknown",
    description:
      "What failed. For an answer that refuses, status is the number, and message the first line of a plain text or the detail, message, error or title of a JSON. Anything else isn't shown, since it may hold keys.",
  },
};

export default {
  kind: "hook",
  id: "use-download",
  title: "useDownload",
  description: "Fetches a large file with its progress, a stop and a proper name.",
  category: "hooks",
  keywords: [
    "download progress",
    "save file",
    "export",
    "content disposition",
    "stream to disk",
    "authorized download",
  ],
  imports: ["Button", "useDownload"],
  usage:
    'export function Export({ token }: { token: string }) {\n  const { download, status, loaded } = useDownload();\n  const request = ({ signal }: { signal: AbortSignal }) =>\n    fetch("/api/export", { signal, headers: { authorization: "Bearer " + token } });\n\n  return (\n    <Button loading={status === "loading"} onClick={() => void download(request)}>\n      Export ({loaded} bytes)\n    </Button>\n  );\n}',
  clientUsage: true,
  examples: ["use-download-basic"],
  notes: [
    {
      id: "link",
      title: "Often a link is better",
      text: "Where no header is needed, <a href download> lets the browser fetch it, show its progress and go on when the page is left.",
    },
    {
      id: "where",
      title: "Where it goes",
      text: 'With as: "ask", browsers that can ask write it to the chosen file as it comes; call download in the press itself. Elsewhere, and by default, it is held in memory and handed to the downloads, so success then means that the browser has it.',
    },
    {
      id: "length",
      title: "Without a length",
      text: "progress needs Content-Length. A packed answer counts other bytes than the header says, so there is no total then. Another server has to expose Content-Disposition for its name to be read.",
    },
  ],
  signature: "useDownload(): UseDownloadReturn",
  parameters: {},
  returns: {
    type: "UseDownloadReturn",
    description: "How far it is, and what starts and ends it.",
    rows,
  },
  accessibility:
    "The hook draws nothing. Show the amount beside a bar, say in a live region that the file is saved or that it failed, and keep the buttons in place while it runs.",
} as const satisfies Item;
