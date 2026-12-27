import type { ConfigMatrixOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<ConfigMatrixOwnProps> = {
  places: {
    type: "readonly ConfigPlace[]",
    description: "Required. The columns, each with id, label and protected.",
  },
  settings: {
    type: "readonly ConfigSetting[]",
    description:
      "Required. The rows, each with key, values and if needed group, secret and description.",
  },
  onChange: {
    type: "(key, place, value: string | null) => unknown",
    description: "Saves one value. Without it nothing can be copied.",
  },
  expected: {
    type: '(setting) => "same" | "different"',
    default: '"same"',
    description: "Whether the values of a setting should be alike.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The text and the space.",
  },
  labels: {
    type: "Partial<Labels>",
    description: "The words, for another language.",
  },
};

export default {
  kind: "component",
  id: "config-matrix",
  title: "Configuration Matrix",
  description:
    "The same settings in several places side by side, with what differs and what is missing.",
  category: "data-display",
  keywords: [
    "environment variables",
    "feature settings",
    "staging vs production",
    "config compare",
    "env table",
  ],
  imports: ["ConfigMatrix"],
  usage:
    'export function Environments() {\n  return (\n    <ConfigMatrix\n      places={[{ id: "test", label: "Test" }, { id: "live", label: "Live", protected: true }]}\n      settings={[{ key: "TIMEOUT", values: { test: "30", live: "60" } }]}\n    />\n  );\n}',
  examples: ["config-matrix-basic", "config-matrix-secrets"],
  exampleTitles: {
    "config-matrix-basic": "Three environments",
    "config-matrix-secrets": "Secrets and values that should differ",
  },
  notes: [
    {
      id: "secrets",
      title: "Secrets",
      text: "For a secret, give a fingerprint as each value, never the secret. The fingerprints are compared and never written, and there is no menu to copy them: your server has to copy a secret itself.",
    },
    {
      id: "values",
      title: "null, missing and empty",
      text: "A place without a key is missing the setting, null is set to nothing, and an empty text is a value, also for a secret: it needs no fingerprint.",
    },
    {
      id: "saving",
      title: "Saving",
      text: "onChange saves one value; hand back new settings when it is saved. A promise shows as saving, and a refused one as Not saved. Check the right to change on your server.",
    },
  ],
  props: [{ component: "ConfigMatrix", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  accessibility:
    "A table with a heading for each setting and place. Each cell says its value and, in words and with a sign, what is wrong with it. Copying is a menu on the cell; a protected place asks first, and the question goes, with a word why, when somebody else changes one of its two values. When a row goes, the focus is on the one that took its place. Keys and values run from left to right in every language.",
} as const satisfies Item;
