import type { DocumentStateIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const documentStateIconProps: PropDocs<DocumentStateIconOwnProps> = {
  state: {
    type: '"draft" | "review" | "signed" | "published" | "archived"',
    default: '"draft"',
    description:
      "How far the document is: a draft, being read by others, signed, out for all to see, or put away.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "document-state-icon",
  title: "Document State Icon",
  description: "A page that is a draft, in review, signed, published or put away.",
  category: "icons",
  keywords: ["file", "page", "draft", "contract", "signature", "publish", "archive", "workflow"],
  imports: ["DocumentStateIcon"],
  usage:
    'export function ContractState({ signed }: { signed: boolean }) {\n  return (\n    <p className="flex items-center gap-2">\n      <DocumentStateIcon state={signed ? "signed" : "review"} />\n      {signed ? "Signed" : "Waiting to be signed"}\n    </p>\n  );\n}',
  examples: [
    "document-state-icon-basic",
    "document-state-icon-steps",
    "document-state-icon-contracts",
    "document-state-icon-sizes",
  ],
  exampleTitles: {
    "document-state-icon-contracts": "In a list of contracts",
    "document-state-icon-sizes": "Sizes and weights",
    "document-state-icon-steps": "From step to step",
  },
  notes: [
    {
      id: "own-states",
      title: "States of your own",
      text: "The five states are drawings, not rules: a contract may go from draft to signed, and a page back from published to review. Where your system has other words, say which drawing belongs to each.",
      code: 'const drawings = { approved: "signed", live: "published", expired: "archived" } as const;\n\n<DocumentStateIcon state={drawings[status]} />',
    },
    {
      id: "colours",
      title: "In colour",
      text: 'The icon has the colour of the text around it. Give a state one of its own where people look for it in a long list, such as `className="data-[state=review]:text-info"`.',
    },
    {
      id: "file-type",
      title: "What kind of file it is",
      text: "File Type Icon says what a file is, this one how far it is. Both beside one name are too much: put this one beside the word for the state.",
    },
  ],
  props: [{ component: "DocumentStateIcon", rows: documentStateIconProps, inherits: svgNote }],
  variants: {
    axes: {
      state: ["draft", "review", "signed", "published", "archived"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
    },
    except: [],
  },
  accessibility:
    "Hidden from screen readers, so put the state in words beside it. Where it stands alone, say it in label. Each state has a shape of its own and needs no colour. Nothing is announced when the state changes.",
  motion:
    "The gaps in the edge of a draft close. The eye opens, the ink writes itself, the globe grows, and the page sinks into the tray as that comes up, all within half a second. Nothing plays when the page opens. With reduced motion every change is there at once.",
} as const satisfies Item;
