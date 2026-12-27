import type { UseDateSegmentsOptions, UseDateSegmentsReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDateSegmentsOptions> = {
  parts: {
    type: "DateFieldToken[]",
    description: "The parts and the texts between them, from dateFieldOrder.",
  },
  value: {
    type: "string | null",
    description:
      'The value, when you keep it yourself: "2026-12-24", "2026-12", "14:30" or "2026-12-24T14:30". null is empty.',
  },
  defaultValue: { type: "string | null", default: "null", description: "What it starts with." },
  onValueChange: {
    type: "(value: string | null) => void",
    description:
      "Called with a whole value, with null once every part is empty, and with null when the focus leaves a value that has lost a part.",
  },
  min: { type: "string | null", description: "The first value allowed. Others can be typed." },
  max: {
    type: "string | null",
    description: "The last value allowed. For times it may be before min, with the night between.",
  },
  check: {
    type: "(value: string) => Reason | undefined",
    description: "What else a value has to be. What you return becomes the problem.",
  },
  onInvalid: {
    type: "(problem) => void",
    description: "Called when the focus leaves, or Enter is pressed, and there is a problem.",
  },
  step: { type: "number", default: "1", description: "How many minutes an arrow key adds." },
  startAt: {
    type: "string | null",
    default: "now",
    description: "Where the arrow keys begin in empty parts.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the names, the digits and the letters. Give dateFieldOrder the same. Without it, en-US until the page is hydrated and the reader's own after that.",
  },
  timeZone: {
    type: "string",
    default: "the reader's",
    description: "Where it is now, for the arrow keys in empty parts.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes the parts out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "The parts can be read, focused and copied but not changed.",
  },
  emptyLabel: {
    type: "string",
    default: '"Empty"',
    description: "What a screen reader says of an empty part.",
  },
  resets: {
    type: "number",
    default: "0",
    description:
      "Goes back to defaultValue, or to value, whenever this number changes: resets of useFieldGroup.",
  },
  rules: {
    type: "Partial<DateSegmentRules>",
    description:
      "For parts that count otherwise, such as a length of time: read, write, settle, limits, most, start, say and parse.",
  },
};

const rows: PropDocs<UseDateSegmentsReturn> = {
  segments: {
    type: "(DateSegmentPart | DateSegmentText)[]",
    description:
      'The parts and the texts between them, in order. Give a part to DateSegment. A text has the type "literal".',
  },
  runs: {
    type: "{ dir, segments }[]",
    description:
      "The same in one or more pieces. Draw each in an element with its dir: in Arabic and Hebrew the hour stays on the left of the minutes.",
  },
  dir: { type: '"ltr" | "rtl"', description: "The direction of the element around the runs." },
  value: {
    type: "string | null",
    description: "The value of what stands there now. null while it is empty or half filled.",
  },
  isEmpty: { type: "boolean", description: "Whether every part is empty." },
  missing: { type: "DateFieldPart[]", description: "The parts that aren't filled in." },
  problem: {
    type: '"incomplete" | "impossible" | "too-early" | "too-late" | Reason | null',
    description: "Why what stands there can't be used. null when it can, and when all is empty.",
  },
  isMarked: {
    type: "boolean",
    description: "Whether the problem has been there since the focus left.",
  },
  setValue: {
    type: "(value: string | null) => void",
    description: "Puts another value in the parts and calls onValueChange.",
  },
  focus: { type: "() => void", description: "Focuses the first empty part, or the last one." },
  groupProps: {
    type: "object",
    description:
      "For the element around the parts, which the arrow keys move in. A press beside the parts focuses the first empty one.",
  },
};

export default {
  kind: "hook",
  id: "use-date-segments",
  title: "useDateSegments",
  description: "The engine behind date, time and duration fields: one small input for each part.",
  category: "hooks",
  keywords: [
    "date input",
    "time input",
    "spinbutton",
    "segments",
    "DateSegment",
    "masked input",
    "custom date field",
  ],
  imports: ["DateSegment", "DateSegmentLiteral", "dateFieldOrder", "useDateSegments"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function Alarm() {\n  const [time, setTime] = useState<string | null>("07:30");\n  const { segments, groupProps } = useDateSegments({\n    parts: dateFieldOrder("en-GB", "minute", { timeOnly: true }),\n    locale: "en-GB",\n    value: time,\n    onValueChange: setTime,\n  });\n\n  return (\n    <div role="group" aria-label="Alarm" dir="ltr" {...groupProps}>\n      {segments.map((segment, i) =>\n        segment.type === "literal" ? (\n          <DateSegmentLiteral key={i}>{segment.text}</DateSegmentLiteral>\n        ) : (\n          <DateSegment key={segment.type} segment={segment} />\n        ),\n      )}\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-date-segments-own", "use-date-segments-in-a-form"],
  exampleTitles: { "use-date-segments-own": "In a frame of your own" },
  notes: [
    {
      id: "when",
      title: "Take a field first",
      text: "Date Field and Time Field are this hook in the library's frame, with a name for the form and a sentence for each mistake. Take the hook when the frame, or what the parts count, has to be another.",
    },
    {
      id: "draw",
      title: "Drawing a part",
      text: "`DateSegment` is an input that keeps its width from one digit to the next. It has no look but that: mark the focus with `focus-within:` on it, and an empty part with `data-empty:`. `className` goes to its box and every other prop to its input.",
      code: '<DateSegment\n  segment={segment}\n  className="rounded-sm px-1 data-empty:text-muted-foreground focus-within:bg-primary focus-within:text-primary-foreground"\n/>',
    },
    {
      id: "half-typed",
      title: "While it is half typed",
      text: "The hook keeps what is typed and calls `onValueChange` with whole values only. A parent that renders again with the same `value` changes nothing in the parts. So `null` doesn't empty a field whose value is `null` already: use `setValue(null)` from the hook.",
    },
    {
      id: "in-a-form",
      title: "In a form",
      text: "Give the value to `useFieldGroup`, which submits it, and its `resets` back to this hook. Spread its `partProps` on each part.",
    },
  ],
  signature: "useDateSegments(options: UseDateSegmentsOptions): UseDateSegmentsReturn",
  parameters: {
    "options.parts": options.parts,
    "options.value": options.value,
    "options.defaultValue": options.defaultValue,
    "options.onValueChange": options.onValueChange,
    "options.min": options.min,
    "options.max": options.max,
    "options.check": options.check,
    "options.onInvalid": options.onInvalid,
    "options.step": options.step,
    "options.startAt": options.startAt,
    "options.locale": options.locale,
    "options.timeZone": options.timeZone,
    "options.disabled": options.disabled,
    "options.readOnly": options.readOnly,
    "options.emptyLabel": options.emptyLabel,
    "options.resets": options.resets,
    "options.rules": options.rules,
  },
  returns: {
    type: "UseDateSegmentsReturn",
    description: "The parts to draw, what stands in them, and what is wrong with it.",
    rows,
  },
  accessibility:
    "Each part is a spinbutton with its name in the reader's language, its number and its words: December for 12, 2 PM for the hour 14. Digits, letters of a month, arrows, Page Up and Page Down, Home, End, Backspace and Delete work in each, and Tab goes through them. After a part is left with a mistake, the parts have `aria-invalid`. Name the group: a part alone says only day or hour.",
  size: {
    limit: 4200,
    why: "It reads keys, phones without key names, input methods, the clipboard and what was typed before the page woke up, for every part of a date and a time, so that no field does it again.",
  },
} as const satisfies Item;
