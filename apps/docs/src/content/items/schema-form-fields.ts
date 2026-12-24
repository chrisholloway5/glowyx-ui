import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "schema-form-fields",
  title: "Schema Form Fields",
  description: "What a Schema Form is made of, and which of its fields are asked for.",
  exports: [
    "FormFieldOption",
    "FormFieldSpec",
    "FormSectionSpec",
    "FormSpec",
    "SchemaFormValues",
    "shownFormFields",
  ],
} as const satisfies Item;
