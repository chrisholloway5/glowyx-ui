import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "structured-data",
  title: "Structured Data",
  description: "Tells search engines what the page is about, from the same facts people read.",
  exports: [
    "JobKind",
    "SchemaCourse",
    "SchemaEvent",
    "SchemaJob",
    "SchemaName",
    "SchemaObject",
    "SchemaOffer",
    "SchemaOptions",
    "SchemaPlace",
    "SchemaProduct",
    "SchemaRecipe",
    "StructuredData",
    "StructuredDataProps",
    "articleSchema",
    "breadcrumbSchema",
    "courseSchema",
    "eventSchema",
    "jobSchema",
    "productSchema",
    "recipeSchema",
  ],
  size: {
    limit: 3000,
    why: "It holds seven functions, each for one kind of page. An app brings those it uses, at about 1 kB with the first.",
  },
} as const satisfies Item;
