import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "pdf-source",
  title: "PDF Source",
  description: "Lets the document viewer draw PDF pages with the pdf.js an app already has.",
  exports: [
    "createPdfSource",
    "DocumentSourceError",
    "DocumentFailure",
    "DocumentOutlineEntry",
    "DocumentPageInfo",
    "DocumentSource",
    "DocumentText",
    "PdfFile",
    "PdfJs",
  ],
} as const satisfies Item;
