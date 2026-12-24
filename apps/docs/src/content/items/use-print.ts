import type { UsePrintOptions, UsePrintReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UsePrintOptions> = {
  title: {
    type: "string",
    default: "the page's title",
    description: "What the browser offers as the file's name when people save a PDF.",
  },
  page: {
    type: "string",
    default: "what people choose",
    description:
      'The paper, as CSS\'s @page has it: "A4", "letter landscape", "62mm 29mm". With "80mm auto" the sheet is as long as the element.',
  },
  margin: {
    type: "string",
    default: "the browser's",
    description: 'The margin of the paper, such as "12mm". On an auto sheet the default is none.',
  },
  light: {
    type: "boolean",
    default: "true",
    description: "Prints in the light colours, from a dark page too.",
  },
  onBefore: {
    type: "() => void | Promise<void>",
    description:
      "Called first, to open what is folded or load the rest. The hook waits for it and for its render. When it rejects, nothing is printed and print rejects.",
  },
};

const rows: PropDocs<UsePrintReturn> = {
  print: {
    type: "() => Promise<void>",
    description:
      "Opens the dialog. The promise settles once it was opened, or in some browsers closed again.",
  },
  printing: {
    type: "boolean",
    description: "true from print() until the dialog is closed.",
  },
};

export default {
  kind: "hook",
  id: "use-print",
  title: "usePrint",
  description: "Prints one part of the page as it looks, without the rest.",
  category: "hooks",
  keywords: ["print", "PDF", "receipt", "invoice", "label", "paper", "react-to-print"],
  imports: ["Button", "usePrint"],
  usageImports: [{ from: "react", names: ["type ReactNode", "useRef"] }],
  usage: `export function Invoice({ children }: { children: ReactNode }) {
  const invoice = useRef<HTMLDivElement>(null);
  const { print } = usePrint(invoice, { title: "Invoice 2041", page: "A4", margin: "15mm" });

  return (
    <>
      <div ref={invoice}>{children}</div>
      <Button onClick={() => print()}>Print the invoice</Button>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-print-basic", "use-print-all-rows", "use-print-label"],
  exampleTitles: {
    "use-print-basic": "A receipt",
    "use-print-all-rows": "Every row, also those that are folded",
    "use-print-label": "A label from a roll",
  },
  notes: [
    {
      id: "how",
      title: "Nothing is copied",
      text: "The element stays where it is, and everything beside it is hidden on paper. So fonts, canvases and what people typed are there, also from inside a Dialog. Boxes around it lose their height and their scrolling, and a long element runs over several sheets. Pictures that load only when they are scrolled to are loaded first, for ten seconds at most.",
    },
    {
      id: "print-classes",
      title: "Small changes for paper",
      text: "Tailwind's `print:` classes work inside. Nobody can scroll on paper, so open boxes inside the element that do: `print:max-h-none print:overflow-visible`. Leave out what can only be pressed with `print:hidden`, and keep a row in one piece with `break-inside-avoid`. An element that is only for paper is `hidden print:block`. The length of an `auto` sheet is measured with the classes of the screen, so keep `print:` classes that make the element longer away from it.",
    },
    {
      id: "browser",
      title: "What belongs to the browser",
      text: "People decide in the dialog about page numbers, the lines at the top and bottom, and whether backgrounds are printed. Most browsers leave backgrounds out, so say a status in words and not only by its colour.",
    },
    {
      id: "own-keys",
      title: "Ctrl+P",
      text: "Printing with the keys or the browser's menu still prints the whole page. Without an element to choose, `window.print()` is all you need.",
    },
    {
      id: "safari",
      title: "In Safari",
      text: "Safari doesn't say when its dialog is closed. There `printing` stays `true`, and a dark page stays light, until the next key or press.",
    },
  ],
  signature:
    "usePrint(ref: RefObject<HTMLElement | null>, options?: UsePrintOptions): UsePrintReturn",
  parameters: {
    ref: {
      type: "RefObject<HTMLElement | null>",
      description: "The element to print. It may appear only in onBefore.",
    },
    "options.title": options.title,
    "options.page": options.page,
    "options.margin": options.margin,
    "options.light": options.light,
    "options.onBefore": options.onBefore,
  },
  returns: { type: "UsePrintReturn", description: "How to print, and whether it does.", rows },
  accessibility:
    'Let the button say what is printed: "Print the receipt". Write out the address of a link that matters on paper, for instance in a `hidden print:inline`.',
  size: {
    limit: 2_600,
    why: "Half of it is the one print rule that undoes every way a box can cut or hold back a long element on paper. Without it the first sheet is also the last.",
  },
} as const satisfies Item;
