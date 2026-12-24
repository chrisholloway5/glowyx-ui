import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "prompt-template-parts",
  title: "Prompt Template Parts",
  description: "Reads a prompt with gaps in braces and puts the values in, on a server too.",
  exports: [
    "parsePromptTemplate",
    "fillPromptTemplate",
    "PromptTemplatePart",
    "PromptTemplateField",
    "PromptTemplateFields",
    "PromptTemplateOption",
    "FilledPrompt",
  ],
} as const satisfies Item;
