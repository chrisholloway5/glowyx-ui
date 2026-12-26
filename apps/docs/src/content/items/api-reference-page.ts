import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "api-reference-page",
  category: "website-templates",
  family: "reading",
  trades: ["software"],
  title: "API Reference Page",
  description: "Every call of an interface: what goes in, what comes back, and the code beside it.",
  keywords: [
    "api docs",
    "openapi",
    "swagger",
    "rest",
    "endpoint",
    "developer documentation",
    "response",
    "curl",
  ],
  stage: true,
  usage: `import { SitePage } from "glowyx-ui";
import { ApiReferencePage } from "@/components/api-reference-page/api-reference-page";
import { SiteFooterDocs } from "@/components/site-footer-docs/site-footer-docs";
import { SiteHeaderDocs } from "@/components/site-header-docs/site-header-docs";

export default function Page() {
  return (
    <SitePage headerHeight="5.5rem">
      <SiteHeaderDocs path="/api" />
      <ApiReferencePage
        foot={<SiteFooterDocs path="/api" previous={null} next={null} question={false} />}
      />
    </SitePage>
  );
}`,
  makeItYours: [
    {
      text: "`fromOpenApi` turns an OpenAPI 3.0 or 3.1 file into the title, the address and every call. Run it on your server or in your build. It follows references within the file, makes one of `allOf` and takes `oneOf` as a choice. Where it meets a rule that it doesn't read, or a call that sends something other than JSON, it stops and names the place. In the file's own words only what stands between backticks is drawn as code, and other Markdown stays as it is. `basics` and `credential` aren't in such a file and are yours to write.",
      code: 'import file from "./openapi.json";\nimport { fromOpenApi } from "@/components/api-reference-page/api-reference-page-openapi";\n\n<ApiReferencePage {...fromOpenApi(file)} basics={[]} credential={null} />',
    },
    {
      text: "Without such a file, write the calls by hand as in `api-reference-page-data.tsx`. The code beside a call is made from the `example` of each field, so the two can't drift apart.",
      code: '{ name: "amount", type: "integer", isRequired: true, text: "In cents.", rule: "From 1 to 99999999", example: 4800 }',
    },
    {
      text: "`languages` in `api-reference-page-code.ts` has cURL, JavaScript, Python and PHP. Another one is a name and a function that writes a request. Put your own library in place of `fetch` there.",
      code: 'const http = { name: "HTTP", write: ({ method, url }) => [method, url].join(" ") };',
    },
    {
      text: "A large interface has a page for each resource. Give each its `href` and name the one to draw: the list keeps all of them and leads to the others.",
      code: '<ApiReferencePage resources={resources} only="refunds" />',
    },
    {
      text: "A call that no longer answers keeps its place with `gone`, and says what to use. `deprecated` is for a call or a field that still works.",
      code: 'gone: { since: "2026-04", use: { label: "Give money back", href: "#create-refund" } }',
    },
    {
      text: "Give `credential` a key that harms nobody: it stands in every example. `null` leaves the header out.",
      code: '<ApiReferencePage credential={{ name: "X-Key", value: "test_123" }} />',
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Comes to a link that skips the list of calls, and then to the list." },
    { keys: "Enter or Space on “4 fields of …”", action: "Shows and hides the fields in a field." },
    {
      keys: "← →",
      action: "Go through the languages, which change in all calls, and through the answers.",
    },
    {
      keys: "↑ ↓",
      action: "Scroll the code of a call, where it is higher than the window and has the focus.",
    },
  ],
  accessibility:
    "Each call is a region with its name, and its fields stand before its code. Fields are lists in lists, so a screen reader says how many there are and how deep it is. The colour of a method only repeats its word, and “Required” is written out. Each field has an address, which opens the fields round it. Without scripts all fields can be unfolded, and the code stands there in the first language with every answer. On paper all of it is unfolded. The page sends no call, since that needs a key.",
  motion: "None, but the arrow of a fold, which turns at once with reduced motion.",
} as const satisfies Item;
