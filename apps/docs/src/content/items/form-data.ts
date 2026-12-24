import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "form-data",
  title: "Form Data",
  description: "Turns a sent form into nested values, and a schema's complaints into field errors.",
  exports: [
    "errorsFromIssues",
    "FormDataObject",
    "FormDataOptions",
    "FormDataValue",
    "FormIssue",
    "fieldName",
    "readFormData",
  ],
} as const satisfies Item;
