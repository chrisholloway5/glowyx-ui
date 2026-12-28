import type { RichTextEditorOwnProps } from "glowyx-ui/rich-text-editor";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { partsNote, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<RichTextEditorOwnProps> = {
  value: {
    type: "string",
    description: 'The text in format, when you keep it yourself. "" is an empty one.',
  },
  defaultValue: { type: "string", default: '""', description: "The text to begin with." },
  onValueChange: {
    type: "(value: string, { text }) => void",
    description:
      'Called at each change, with "" when nothing is left. text has the letters alone, a line for each block, for a count or a preview.',
  },
  format: {
    type: '"html" | "json"',
    default: '"html"',
    description:
      "What the value is: HTML, or the JSON of Lexical as text. JSON that isn't Lexical's throws an error.",
  },
  features: {
    type: "RichTextFeature[]",
    default: "richTextFeatures",
    description:
      "What the text may have. Anything else goes, whether it was typed, pasted or in the value.",
  },
  placeholder: {
    type: "string",
    description: "Shown where the first line will be, while there is none.",
  },
  minHeight: {
    type: "number | string",
    default: '"6rem"',
    description: "The height of the text at least, in px or with a unit.",
  },
  maxHeight: {
    type: "number | string",
    description:
      "The height from which the text scrolls. Without it, the field grows with the text.",
  },
  onImagePaste: {
    type: "(file: File) => Promise<string | { src, alt }>",
    description:
      "Uploads a picture that was pasted or dropped, and gives its address. The picture stands there dimmed until then. Without it, pictures are refused with a word.",
  },
  onLinkRequest: {
    type: "(address: string | null) => string | null | Promise<string | null>",
    description:
      'Asks for the address of a link, on Ctrl+K or Cmd+K and when run("link") is called without one. It gets the address at the caret. Give "" to take the link away, null to change nothing.',
  },
  additions: {
    type: "RichTextAddition[]",
    description:
      "Kinds of nodes that the editor doesn't have, such as a mention, each with its way from HTML and back. Those of the first render stay.",
  },
  name: {
    type: "string",
    description: "The name in the form's data. The name of a Field around it comes first.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether a form can't be sent without a text. Blank lines are none.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the text, which can be read and copied but not changed.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The text and the room around it, as Input's.",
  },
  variant: fieldVariantRow,
  labels: {
    type: "Partial<RichTextLabels>",
    description:
      "The words it says itself: names of the formats, on and off, tabHint, tabFree, and pictureAdding, pictureAdded, pictureFailed, pictureRefused, fileRefused and linkRefused.",
  },
};

export default {
  kind: "component",
  id: "rich-text-editor",
  title: "Rich Text Editor",
  category: "forms",
  description: "Formatted text with headings, lists and links, for comments, articles and mails.",
  keywords: [
    "wysiwyg",
    "text editor",
    "html editor",
    "formatting",
    "lexical",
    "contenteditable",
    "tiptap",
    "quill",
  ],
  ownPackages: [
    "lexical",
    "@lexical/code-core",
    "@lexical/history",
    "@lexical/link",
    "@lexical/list",
    "@lexical/markdown",
    "@lexical/rich-text",
  ],
  imports: ["RichTextEditor"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Comment() {
  const [html, setHtml] = useState("");
  return (
    <RichTextEditor
      aria-label="Comment"
      value={html}
      onValueChange={setHtml}
      features={["bold", "italic", "link", "bullets"]}
      placeholder="Write a comment"
    />
  );
}`,
  clientUsage: true,
  examples: [
    "rich-text-editor-basic",
    "rich-text-editor-full",
    "rich-text-editor-images",
    "rich-text-editor-form",
    "rich-text-editor-read-only",
  ],
  exampleTitles: {
    "rich-text-editor-basic": "With buttons of your own",
    "rich-text-editor-full": "An article",
    "rich-text-editor-images": "Pasted pictures",
    "rich-text-editor-form": "In a form",
  },
  notes: [
    {
      id: "its-own-path",
      title: "Its own path",
      text: "It stands on Lexical, which you install beside glowyx-ui. So it isn't in the main entry, and an app that doesn't use it needs no Lexical: import it from `glowyx-ui/rich-text-editor`. Lexical adds about 110 KB (gzipped) to a page with an editor.",
    },
    {
      id: "clean-on-the-server",
      title: "Clean it on the server too",
      text: 'The editor takes out scripts, handlers, styles and unsafe links, whatever is pasted or in the value. But anybody can send your server a text without the editor. Clean the HTML there before you show it to others, with a list of what may stay: the tags of your `features`, `href` with http, https, mailto or tel, and `src` and `alt` of pictures. A picture is loaded from wherever its address leads, and that server learns who reads the text: allow your own addresses alone, or leave "image" out.',
    },
    {
      id: "what-stays",
      title: "What stays of a pasted text",
      text: "Headings, lists, links and marks stay, from a web page, an email or a word processor. Fonts, colours and alignment go. A table becomes a line for each row, with its words in it. In code, only the letters arrive.",
    },
    {
      id: "buttons",
      title: "Buttons",
      text: '`useRichText` works in everything inside the editor. `isActive("bold")` says `true`, `false`, or `"mixed"` when only a part of the selection is bold. `run("bold")` turns it on or off. A press on a button in the frame leaves the caret in the text.',
      code: `function Bold() {
  const { isActive, run } = useRichText();
  return (
    <button aria-pressed={isActive("bold")} onClick={() => run("bold")}>
      Bold
    </button>
  );
}

<RichTextEditor aria-label="Note">
  <Bold />
  <RichTextContent />
</RichTextEditor>`,
    },
    {
      id: "links",
      title: "Links",
      text: 'Pasting an address over a selection links it. For Ctrl+K and a button, give `onLinkRequest` a function that asks for the address, in a dialog of yours or with `promptText`. The caret comes back afterwards. `run("link", "example.com")` sets one yourself, and gives `false` for an address that isn\'t safe.',
    },
    {
      id: "as-you-type",
      title: "Formats as you type",
      text: 'At the start of a line, "- " and "1. " begin a list, "## " and "### " a heading, "> " a quote, three backticks code and "--- " a divider. Two stars on each side of a word make it bold, and one makes it italic. Undo gives the letters back.',
    },
    {
      id: "pictures",
      title: "Pictures",
      text: "A picture is in the value once its address is there, so a form that is sent before goes without it. Give an `alt` with the address, or people who can't see the picture don't know of it. Pictures in a copied web page stay out: they are on somebody else's server. The file can be anything that calls itself a picture, so check it on your server, and don't serve an SVG from your own address: it can hold a script.",
    },
    {
      id: "a-value-from-elsewhere",
      title: "A value from elsewhere",
      text: "Change `value` while somebody writes, and the caret stays between the same letters. A value that says the same in other words changes nothing, and Undo goes on. While an input method is at a word, in Japanese for example, a value from elsewhere doesn't break into it: `onValueChange` tells you the text with the word then, for you to bring both together.",
    },
    {
      id: "nodes-of-your-own",
      title: "Mentions and other nodes",
      text: "For something that the editor doesn't have, such as a mention, a comment or a place to fill in, write a node of Lexical and give it in `additions`. `$read` makes it of an element in HTML, also of a pasted one, so check what is in it. `$write` says which element it is, also when it is copied. The editor escapes it, but an address in an attribute is for you to check. A node holds words, in a line or as a block of its own, and no paragraphs, lists or tables. It draws itself in `createDOM`: what `decorate` gives back isn't shown. A child of the editor puts it in, with the `editor` of `useRichText`.",
      code: `const mention: RichTextAddition<MentionNode> = {
  node: MentionNode,
  $read: (element) => {
    const { person } = element.dataset;
    return person ? $createMention(person, element.textContent ?? "") : null;
  },
  $write: (node) => ({
    tag: "span",
    attributes: { "data-person": node.getPerson() },
    text: node.getTextContent(),
  }),
};

<RichTextEditor aria-label="Comment" additions={[mention]} />`,
    },
  ],
  props: [
    { component: "RichTextEditor", rows: ownProps, inherits: partsNote },
    {
      component: "RichTextContent",
      rows: {
        spellCheck: {
          type: "boolean",
          default: "true",
          description: "Whether the browser marks spelling mistakes.",
        },
      },
      inherits: {
        ...renderNote("div"),
        text: "The text itself, which RichTextEditor draws when it has no children. Takes any div attribute. More on render in",
      },
    },
    {
      component: "useRichText()",
      rows: {
        features: { type: "RichTextFeature[]", description: "What the editor allows." },
        isActive: {
          type: '(command) => boolean | "mixed"',
          description: "Whether what is selected has a format, or only a part of it.",
        },
        run: {
          type: "(command, value?) => boolean",
          description:
            'Turns a format on or off. The commands are the features without "image", and "paragraph", "undo" and "redo". "link" takes an address, or null to take the link away. Says whether it did anything.',
        },
        link: { type: "string | null", description: "The address of the link at the caret." },
        canUndo: { type: "boolean", description: "Whether there is a step to take back." },
        canRedo: { type: "boolean", description: "Whether there is a step to go forward again." },
        disabled: {
          type: "boolean",
          description: "Whether the text can't be changed: the editor is disabled or read-only.",
        },
        focus: { type: "() => void", description: "Puts the caret back where it was." },
        editor: {
          type: "LexicalEditor",
          description: "Lexical's own editor, for what isn't here.",
        },
      },
    },
  ],
  // The example keeps its text itself, as HTML.
  panel: { controls: { RichTextEditor: { format: false, defaultValue: false } } },
  size: {
    limit: 9_000,
    why: "The whole binding to Lexical is ours, with pasting, pictures, keys, commands and what is spoken. Lexical itself comes on top, for the pages that have an editor.",
  },
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      features: ["basic", "full"],
      state: ["default", "empty", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { variant: ["plain"], features: ["full"] },
        why: "A long text with every format wants a frame around it and its buttons.",
      },
      {
        when: { features: ["full"], state: ["empty"] },
        why: "Without a text there are no formats to see.",
      },
      {
        when: { size: ["sm", "lg"], features: ["full"] },
        why: "The size does the same to all the buttons, and the basic ones show it.",
      },
      {
        when: { size: ["sm", "lg"], state: ["empty", "invalid", "disabled", "read-only"] },
        why: "A state looks the same in every size.",
      },
    ],
  },
  keyboard: [
    { keys: "Ctrl + B, I, U / Cmd + B, I, U", action: "Bold, italic and underlined." },
    { keys: "Ctrl + K / Cmd + K", action: "Asks for the address of a link, with onLinkRequest." },
    { keys: "Ctrl + Z / Cmd + Z", action: "Takes a step back. With Shift, one forward." },
    { keys: "Enter", action: "A new block, or out of a list on its empty last line." },
    { keys: "Shift + Enter", action: "A new line in the same block." },
    { keys: "Tab", action: "Leaves the text. In a list and in code it moves the line in." },
    {
      keys: "Shift + Tab",
      action: "Leaves the text. In a list and in code it moves the line out.",
    },
    { keys: "Escape", action: "In a list or in code: the next Tab leaves the text." },
    { keys: "Ctrl / Cmd + click", action: "Opens a link in a new tab." },
  ],
  accessibility:
    "The text is a textbox of several lines, named by its Field's label or by aria-label, and described by its description and error. A format that begins or ends is spoken: \"bold on\". Where Tab moves a line in, the description says that Escape frees it, and Escape says so too. Both also stand below the text once Tab has moved something, for those who see it. Escape doesn't close a dialog around the editor then. Whoever comes back with Tab finds the caret where it was. A picture has the alt that you give with its address.",
  motion:
    "A picture on its way pulses, and stands still with reduced motion. The frame changes colour over 150 ms, at once with reduced motion.",
} as const satisfies Item;
