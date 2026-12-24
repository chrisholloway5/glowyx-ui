import type { UseCopyOptions, UseCopyReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseCopyOptions> = {
  resetAfter: {
    type: "number",
    default: "2000",
    description:
      'How long "copied" and "failed" stay, in milliseconds. Infinity keeps them until reset().',
  },
};

const rows: PropDocs<UseCopyReturn> = {
  copy: {
    type: "(source: CopySource, options?: { near?: Element }) => Promise<boolean>",
    description:
      "Copies text, { text, html } or what a function fetches. Resolves to true only if it is on the clipboard, and never rejects. near is the button that was pressed.",
  },
  status: {
    type: '"idle" | "copying" | "copied" | "failed"',
    description: 'How the last copy went. "copying" only while a function fetches the text.',
  },
  copied: { type: "boolean", description: 'Short for status === "copied".' },
  reset: {
    type: "() => void",
    description: 'Back to "idle" at once. A copy under way still ends, but shows nothing any more.',
  },
};

export default {
  kind: "hook",
  id: "use-copy",
  title: "useCopy",
  description: "Copies text and tells for two seconds whether it worked.",
  category: "hooks",
  keywords: [
    "clipboard",
    "copy to clipboard",
    "copy button",
    "useClipboard",
    "copied",
    "share link",
  ],
  imports: ["Button", "useCopy"],
  usage: `export function CopyLink({ link }: { link: string }) {
  const { copy, status } = useCopy();

  return (
    <div>
      <Button onClick={(event) => copy(link, { near: event.currentTarget })}>Copy link</Button>
      <p role="status">
        {status === "copied" && "Copied"}
        {status === "failed" && "Could not copy"}
      </p>
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-copy-basic", "use-copy-failed", "use-copy-fetched"],
  exampleTitles: {
    "use-copy-basic": "A button of your own",
    "use-copy-failed": "When the browser refuses",
    "use-copy-fetched": "A link that is made on the press",
  },
  notes: [
    {
      id: "in-the-press",
      title: "Copy in the press itself",
      text: "Browsers let a page copy only as the answer to a press, and Safari forgets the press after an `await`. For text that has to be fetched, give `copy` the function that fetches it.",
      code: "// Wrong: Safari refuses\nonClick={async () => copy(await makeLink())}\n\n// Right\nonClick={() => copy(makeLink)}",
    },
    {
      id: "near",
      title: "The button in near",
      text: "On plain http and in some frames there is no clipboard API, and the text is copied by selecting it on the page. Behind an open dialog nothing can be selected, so the hook has to know where the button is. Hand it `event.currentTarget`.",
    },
    {
      id: "several",
      title: "Several copies",
      text: "A second press starts the two seconds anew. While two texts are being fetched the later press decides, also about what is on the clipboard, and the earlier `copy` resolves to `false`. In a list, give each row a component with a hook of its own, so that each has its own tick.",
    },
    {
      id: "after-unmount",
      title: "After the component is gone",
      text: "Copying goes on to its end, so an entry of a menu that closes on the press still copies. Say so in a toast then, by the answer of `copy`.",
    },
    {
      id: "without-react",
      title: "Without a component",
      text: "`copyText` does the same in plain code. It resolves to `true` or `false` and keeps no state.",
    },
  ],
  signature: "useCopy(options?: UseCopyOptions): UseCopyReturn",
  parameters: { "options.resetAfter": options.resetAfter },
  returns: {
    type: "UseCopyReturn",
    description:
      "The function that copies, and how it went. copy and reset are the same in every render.",
    rows,
  },
  accessibility:
    'A tick is silent, so say "Copied" or "Could not copy" in an element with `role="status"` that is there from the start. Leave the focus where it is, and keep the button\'s name: some screen readers read a name that changes under the focus twice.',
} as const satisfies Item;
