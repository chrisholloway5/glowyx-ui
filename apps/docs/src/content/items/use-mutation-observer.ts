import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-mutation-observer",
  title: "useMutationObserver",
  description:
    "Runs your function when other code changes an element's children, text or attributes.",
  category: "hooks",
  keywords: [
    "dom observer",
    "content editable",
    "rich text editor",
    "attribute changed",
    "third party widget",
    "browser extension",
    "DOM changed",
  ],
  imports: ["useMutationObserver"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Editor() {
  const editor = useRef<HTMLDivElement>(null);
  const [words, setWords] = useState(0);

  // The editor is somebody else's: React knows nothing of what happens inside it.
  useMutationObserver(
    editor,
    () => {
      // Not textContent, which knows nothing of lines and makes one word of two.
      const text = editor.current?.innerText.trim() ?? "";
      setWords(text === "" ? 0 : text.split(/\\s+/).length);
    },
    { characterData: true, childList: true, subtree: true },
  );

  return (
    <div>
      <div
        ref={editor}
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label="Note"
        className="min-h-24 border"
      />
      <p>{words} words</p>
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-mutation-observer-basic", "use-mutation-observer-attribute"],
  exampleTitles: {
    "use-mutation-observer-basic": "The words in an editor",
    "use-mutation-observer-attribute": "A box that somebody resizes",
  },
  notes: [
    {
      id: "own-children",
      title: "This or your own state",
      text: "Take this hook for content that React didn't make: a rich text editor, a map, a widget of another firm. It also tells of what React changes there, but you know already when your own children change: a state says it better.",
    },
    {
      id: "circle",
      title: "Changes you make yourself come back",
      text: "If `onChange` changes the element that is watched, that is told as well, which can go on for ever and freeze the page. Call `observer.takeRecords()` after your change to throw away what it has added.",
    },
    {
      id: "kinds",
      title: "What it watches",
      text: "The browser tells only of the kinds you name. If you name none, the hook watches `childList` and `subtree`: children that come, go or move, and theirs. `attributeFilter` alone is enough to watch the attributes with these names.",
    },
    {
      id: "when",
      title: "When it is called",
      text: "Changes that happen at once come in one call, before the next paint. An element that React replaces is followed.",
    },
    {
      id: "child",
      title: "An element that comes later",
      text: "The hook looks at the ref whenever its own component renders. If a child shows and hides the element by itself, call the hook in that child.",
    },
  ],
  signature:
    "useMutationObserver(ref: RefObject<Element | null>, onChange: (records: MutationRecord[], observer: MutationObserver) => void, options?: UseMutationObserverOptions): void",
  parameters: {
    ref: { type: "RefObject<Element | null>", description: "The element to watch." },
    onChange: {
      type: "(records: MutationRecord[], observer: MutationObserver) => void",
      description:
        "Gets the records of one batch of changes and the observer that found them. It may be a new function in every render.",
    },
    "options.childList": {
      type: "boolean",
      description:
        "Whether to tell of children that are added, taken away or moved. Taken when no kind of change is named.",
    },
    "options.attributes": {
      type: "boolean",
      description: "Whether to tell of attributes that are added, taken away or changed.",
    },
    "options.attributeFilter": {
      type: "string[]",
      description: "The names of the attributes to tell of, and no others.",
    },
    "options.attributeOldValue": {
      type: "boolean",
      description: "Whether each attribute record carries the value it had before.",
    },
    "options.characterData": {
      type: "boolean",
      description: "Whether to tell of a text that changes.",
    },
    "options.characterDataOldValue": {
      type: "boolean",
      description: "Whether each text record carries the text it had before.",
    },
    "options.subtree": {
      type: "boolean",
      description:
        "Whether to watch everything inside the element as well. Taken when no kind of change is named.",
    },
    "options.enabled": {
      type: "boolean",
      default: "true",
      description: "Whether to watch. Turned on again, it begins with a new watch.",
    },
  },
  returns: {
    type: "void",
    description: "Nothing. It stops when the component leaves the page.",
  },
  accessibility:
    "It shows and says nothing. What changes by itself and matters has to be said in a status region of your own.",
} as const satisfies Item;
