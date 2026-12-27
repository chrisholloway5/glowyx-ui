// @vitest-environment jsdom
/** What strangers send as a rich text, and what becomes of one that is written, pasted and formatted. */
import { registerList } from "@lexical/list";
import { registerRichText } from "@lexical/rich-text";
import * as fc from "fast-check";
import {
  $create,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isTextNode,
  $selectAll,
  createEditor,
  FORMAT_TEXT_COMMAND,
  INSERT_PARAGRAPH_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  REMOVE_TEXT_COMMAND,
  UNDO_COMMAND,
} from "lexical";
import { expect } from "vitest";
import { richTextFeatures } from "../../src/components/ui/rich-text-editor.js";
import {
  $enterInCode,
  $insertObject,
  $moveItem,
  $setKind,
  $setLink,
  type Kind,
} from "../../src/lib/rich-text-commands.js";
import {
  $createPicture,
  $writeHtml,
  $writeJson,
  DividerNode,
  keepAllowed,
  type RichTextFeature,
  richTextNodes,
  textMarks,
  typedAddress,
} from "../../src/lib/rich-text-format.js";
import { plainText } from "../../src/lib/rich-text-letters.js";
import { $paste } from "../../src/lib/rich-text-paste.js";
import { $keepPlace, $putPlace } from "../../src/lib/rich-text-place.js";
import { $appendBlocks, $readHtml, $readJson } from "../../src/lib/rich-text-read.js";
import { registerUndo } from "../../src/lib/rich-text-undo.js";
import { additions, through } from "../rich-text.js";
import { holds, reads, textOf } from "./fuzz.js";

const tags =
  "p h1 h2 h4 ul ol li blockquote pre b i u s code a br hr img div span table tr td".split(" ");
const html = [
  ...tags.flatMap((tag) => [`<${tag}>`, `<${tag}>`, `</${tag}>`]),
  '<a href="https://example.com/a">',
  '<a href="javascript:alert(1)">',
  '<a href=" java\nscript:alert(1)" onclick="alert(1)">',
  '<img src="https://example.com/a.png" alt="A">',
  '<img src=x onerror="alert(1)">',
  '<img src="data:text/html,x">',
  '<img src="cid:1" alt="\u{1f600}">',
  '<img name="body">',
  '<a href="\u00a0javascript:alert(1)">',
  '<a href="help/a:b?c:d">',
  "<form>",
  '<form name="body">',
  "</form>",
  '<input name="childNodes">',
  '<button id="closest">',
  '<input name="getAttribute">',
  "<select><option>",
  "<textarea>",
  "<details><summary>",
  "<video>",
  '<span style="font-weight:700">',
  '<p style="mso-list:l0 level2 lfo1">',
  '<p style="mso-list:l0 level0 lfo1">',
  '<p style="mso-list:l0 level5 lfo1">',
  '<span style="mso-list:Ignore">1.</span>',
  '<ol start="7">',
  '<pre><code class="language-ts">',
  "<script>",
  "</script>",
  "<style>",
  "<!--",
  "-->",
  "<svg>",
  "<math>",
  "<template>",
  "&lt;",
  "&nbsp;",
  "&#0;",
  " ",
  "  ",
  "\n",
  "a",
  "b c",
  "é",
  "\u{1f600}",
  "\ud83d",
  "\u200b",
  "\u202e",
  "\r",
];
/** Those of nodes that an app adds. */
const added = [
  ...html,
  ...["mark", "aside", "video"].flatMap((tag) => [`<${tag}>`, `<${tag}>`, `</${tag}>`]),
  '<span data-person="1">',
  '<span data-person="&quot;&gt;">',
  "</span>",
  '<img class="smiley">',
];
const everything = new Set<RichTextFeature>(richTextFeatures);
const discrete = { discrete: true } as const;

function editorOf(value: string, allowed: ReadonlySet<RichTextFeature> = everything, json = false) {
  const editor = createEditor({
    nodes: richTextNodes,
    onError: (error) => {
      throw error;
    },
  });
  registerRichText(editor);
  registerList(editor);
  keepAllowed(editor, allowed);
  editor.update(
    () => $appendBlocks(json ? $readJson(value) : $readHtml(value, { allowed, pictures: true })),
    discrete,
  );
  editor.update(() => {
    if ($getRoot().isEmpty()) $appendBlocks([]);
  }, discrete);
  return editor;
}
const written = (editor: LexicalEditor) => editor.read($writeHtml);
const lettersIn = (editor: LexicalEditor) =>
  editor.getEditorState().read(() => $getRoot().getTextContent().replace(/\s/g, ""), { editor });

/** The text goes out as it comes in, with all its letters, and with nothing that could run. */
function expectSound(editor: LexicalEditor, allowed: ReadonlySet<RichTextFeature> = everything) {
  const out = written(editor);
  const again = editorOf(out, allowed);
  expect(written(again)).toBe(out);
  expect(lettersIn(again)).toBe(lettersIn(editor));
  const { body } = new DOMParser().parseFromString(out, "text/html");
  expect(body.textContent?.replace(/\s/g, "")).toBe(lettersIn(editor));
  for (const element of body.querySelectorAll("*")) {
    expect("p h2 h3 ul ol li blockquote pre strong em u s code a br hr img".split(" ")).toContain(
      element.localName,
    );
    for (const { name, value } of element.attributes) {
      expect(["href", "target", "rel", "src", "alt", "start", "class"]).toContain(name);
      if (name === "href") expect(value).toMatch(/^(https?|mailto|tel):|^[^:/?#]*([/?#]|$)/);
      if (name === "src") expect(value).toMatch(/^(https?|blob|data):|^[^:]*$/);
      if (name === "class") expect(value).toMatch(/^language-[\w+#.-]+$/);
    }
  }
}

reads("plainText of HTML", html, (text) => plainText(text, "html"));
reads(
  "plainText of JSON",
  ['{"root":', '{"children":[', '"text":"', '"', "{", "}", "]", "null"],
  (text) => plainText(text, "json"),
);
reads("typedAddress", ["a", ".", "@", ":", "/", "www.", "https://", " ", "?", "#"], typedAddress);

const features = fc.subarray([...richTextFeatures]).map((some) => new Set<RichTextFeature>(some));
holds(
  "a rich text goes out as it comes in",
  [textOf(html)],
  (text) => expectSound(editorOf(text)),
  {
    runs: 300,
    limit: 3000,
  },
);
holds(
  "a rich text keeps its letters, whatever it may have",
  [textOf(html), features],
  (text, allowed) => {
    const editor = editorOf(text, allowed);
    expect(lettersIn(editor)).toBe(lettersIn(editorOf(text)));
    expectSound(editor, allowed);
  },
  { runs: 200, limit: 3000 },
);
holds(
  "a rich text is the same by way of JSON",
  [textOf(html)],
  (text) => {
    const editor = editorOf(text);
    const json = editor.read($writeJson);
    if (!json) return;
    expect(written(editorOf(json, everything, true))).toBe(written(editor));
  },
  { runs: 200, limit: 3000 },
);

holds(
  "a rich text goes out as it comes in, with nodes that an app adds",
  [textOf(added)],
  (text) => {
    const out = through(text, { additions });
    expect(through(out, { additions })).toBe(out);
    // The mention takes whatever letters are in it, those of a <video> too, and no smiley of a picture.
    if (text.includes("data-person")) return;
    const letters = (html: string) => plainText(html, "html").replace(/\s/g, "");
    expect(letters(out)).toBe(letters(through(text)));
  },
  { runs: 200, limit: 3000 },
);

/** Puts the caret, or a selection, somewhere. */
function $choose(from: number, to: number | null): void {
  const all: LexicalNode[] = [];
  const visit = (node: LexicalNode) => {
    if ($isTextNode(node) || ($isElementNode(node) && node.isEmpty())) all.push(node);
    else if ($isElementNode(node)) node.getChildren().forEach(visit);
  };
  visit($getRoot());
  const at = (number: number) => {
    const node = all[Math.floor(number / 100) % all.length] as LexicalNode;
    return {
      node,
      offset: $isTextNode(node) ? (number % 100) % (node.getTextContentSize() + 1) : 0,
    };
  };
  if (all.length === 0) {
    $getRoot().selectEnd();
    return;
  }
  const start = at(from);
  const end = to === null ? start : at(to);
  const selection = $getRoot().select(0, 0);
  selection.anchor.set(
    start.node.getKey(),
    start.offset,
    $isTextNode(start.node) ? "text" : "element",
  );
  selection.focus.set(end.node.getKey(), end.offset, $isTextNode(end.node) ? "text" : "element");
}

type Step = [name: string, detail: string];
const kinds: Kind[] = ["paragraph", "h2", "h3", "bullets", "numbers", "quote", "codeblock"];
const step: fc.Arbitrary<Step> = fc.oneof(
  fc.tuple(fc.constant("kind"), fc.constantFrom<string>(...kinds)),
  fc.tuple(fc.constant("mark"), fc.constantFrom<string>(...textMarks.map(({ format }) => format))),
  fc.tuple(fc.constant("paste"), textOf(html, 10)),
  fc.tuple(
    fc.constant("words"),
    fc.constantFrom("x", "one\ntwo", "one\n\ntwo", "https://example.com"),
  ),
  fc.tuple(fc.constant("link"), fc.constantFrom("https://example.com/b", "")),
  fc.tuple(
    fc.constantFrom("type", "enter", "delete", "in", "out", "divider", "picture", "all"),
    fc.constant(""),
  ),
);

function $do(editor: LexicalEditor, [name, detail]: Step): void {
  const options = { allowed: everything, pictures: true };
  if (name === "kind") $setKind(editor, detail as Kind);
  else if (name === "mark") editor.dispatchCommand(FORMAT_TEXT_COMMAND, detail as "bold");
  else if (name === "paste") $paste(detail, "", options);
  else if (name === "words") $paste("", detail, options);
  else if (name === "link") $setLink(detail || null);
  else if (name === "type") $getSelection()?.insertText("x");
  else if (name === "enter")
    $enterInCode() || editor.dispatchCommand(INSERT_PARAGRAPH_COMMAND, undefined);
  else if (name === "delete") editor.dispatchCommand(REMOVE_TEXT_COMMAND, null);
  else if (name === "in" || name === "out") $moveItem(editor, name === "out");
  else if (name === "divider") $insertObject($create(DividerNode));
  else if (name === "picture") $insertObject($createPicture("https://example.com/c.png", "C"));
  else $selectAll();
}

holds(
  "a rich text stays sound through commands, and Undo gives it back",
  [
    textOf(html, 12),
    fc.array(fc.tuple(step, fc.nat(9999), fc.option(fc.nat(9999))), { minLength: 1, maxLength: 5 }),
  ],
  (text, steps) => {
    const editor = editorOf(text);
    registerUndo(editor, 0);
    editor.update(() => $getRoot().selectStart(), discrete);
    const first = written(editor);
    for (const [step, from, to] of steps) {
      editor.update(() => $choose(from, to), discrete);
      editor.update(() => $do(editor, step), discrete);
      expectSound(editor);
      // The caret is in the text, and finds its place again in the same one.
      editor.update(() => {
        const place = $keepPlace();
        $putPlace(place);
        expect($keepPlace().caret).toEqual(place.caret);
      }, discrete);
    }
    for (let i = 0; i < steps.length * 3; i += 1) {
      editor.update(() => void editor.dispatchCommand(UNDO_COMMAND, undefined), discrete);
    }
    expect(written(editor)).toBe(first);
  },
  { runs: 300, limit: 5000 },
);
