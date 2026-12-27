import type {
  LinkGuardDialogOwnProps,
  LinkGuardDialogProps,
  LinkGuardLabels,
  LinkGuardOwnProps,
  UseLinkGuardReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, renderNote } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const guardProps: PropDocs<LinkGuardOwnProps> = {
  trusted: {
    type: "readonly string[] | ((url: URL) => boolean)",
    description:
      'The sites that open without a question: a list of hosts, such as ["docs.example.com"], or a function that says so for each address. Your own site always opens.',
  },
  onTrust: {
    type: "(host: string) => void",
    description:
      'Offers "Always open links to…", and is called with the host when somebody chose it and opened the link. Without it nothing is offered.',
  },
  onOpen: {
    type: "(url: URL) => void",
    description:
      "Called when the guard opens an address. A link to a trusted site opens by itself, without this.",
  },
  dialog: {
    type: "ReactElement",
    default: "<LinkGuardDialog />",
    description: "The dialog. Pass a LinkGuardDialog with labels for words of your own.",
  },
};

const dialogProps: PropDocs<LinkGuardDialogOwnProps & Pick<LinkGuardDialogProps, "container">> = {
  labels: {
    type: "Partial<LinkGuardLabels>",
    description: "Your own words. Those you leave out stay in English. See the table below.",
  },
  container: containerRow("the dialog"),
};

const labelRows: PropDocs<LinkGuardLabels> = {
  title: { type: "string", default: "Open this link?", description: "The dialog's name." },
  leadsTo: {
    type: "(host: string) => string",
    default: "It leads to example.com.",
    description: "Says the host in words, as an address is hard to hear.",
  },
  address: {
    type: "string",
    default: "Address",
    description: "The name of the address when it is so long that it scrolls.",
  },
  mismatch: {
    type: "(named: string, host: string) => string",
    default: "The link says bank.example, but it leads to evil.example.",
    description: "Said when the link's words name another site.",
  },
  lookalike: {
    type: "string",
    default: "Some letters of this name look like others. It may not be the site you think of.",
    description: "Said when the host has letters that pass for others.",
  },
  trust: {
    type: "(host: string) => string",
    default: "Always open links to example.com",
    description: "The label of the checkbox.",
  },
  copy: { type: "string", default: "Copy", description: "The button that copies the address." },
  copied: { type: "string", default: "Copied", description: "What it says afterwards." },
  notCopied: {
    type: "string",
    default: "Not copied",
    description: "What it says when the browser refused.",
  },
  cancel: { type: "string", default: "Cancel", description: "The button that opens nothing." },
  open: { type: "string", default: "Open", description: "The link that opens the address." },
  blockedTitle: {
    type: "string",
    default: "This link can't be opened",
    description: "The dialog's name for an address that never opens.",
  },
  blocked: {
    type: "string",
    default: "Its address isn't one of a website, or it hides where it leads.",
    description: "Why that is so.",
  },
  close: { type: "string", default: "Close", description: "The only button then." },
};

const hookRows: PropDocs<UseLinkGuardReturn> = {
  open: {
    type: "(href: string) => void",
    description:
      "Opens an address in a new tab, after the question unless its site is trusted. Call it in the press itself.",
  },
};

export default {
  kind: "component",
  id: "link-guard",
  title: "Link Guard",
  description: "Shows where a link in an answer really leads, before people leave your site.",
  category: "ai",
  keywords: [
    "external link warning",
    "link safety",
    "leaving site",
    "phishing",
    "untrusted link",
    "prompt injection",
    "chat",
  ],
  imports: ["LinkGuard"],
  usage:
    'export function Answer({ html }: { html: string }) {\n  return (\n    <LinkGuard trusted={["docs.example.com"]}>\n      <div dangerouslySetInnerHTML={{ __html: html }} />\n    </LinkGuard>\n  );\n}',
  examples: ["link-guard-basic", "link-guard-mismatch", "link-guard-trusted"],
  picture: { press: "the timetable" },
  exampleTitles: {
    "link-guard-basic": "An answer with two links",
    "link-guard-mismatch": "Words that name another site",
    "link-guard-trusted": "Sites that open without asking",
  },
  notes: [
    {
      id: "covers",
      title: "What it covers",
      text: "It listens on the element around the text, so every link inside is covered, whichever Markdown engine drew it. Ctrl, Shift and the middle button are asked too. The browser's own menu can't be. Links to your own site, jumps within the page, mail addresses and telephone numbers stay as they are, and so does a link whose press another handler has dealt with. Without JavaScript the links work as usual.",
    },
    {
      id: "never",
      title: "Addresses that never open",
      text: "An address that would run a script never opens, nor does one that puts a name before an `@`: `https://bank.example@evil.example` leads to evil.example. The dialog then only says so. It isn't a filter: clean HTML that a model or a stranger wrote before you put it on a page.",
    },
    {
      id: "trust",
      title: "Trusted sites",
      text: "A host counts for itself alone: `example.com` doesn't let in `docs.example.com`, since many hosts belong to others than their neighbours. For a whole family pass a function. Keep what `onTrust` gives you with the account. It isn't offered when the dialog warns.",
      code: '<LinkGuard trusted={(url) => url.host === "example.com" || url.host.endsWith(".example.com")}>\n  {answer}\n</LinkGuard>',
    },
    {
      id: "pictures",
      title: "Pictures ask nobody",
      text: "A picture is fetched without a press, and its address can carry a conversation away. Allow pictures only from places you know: `safeUrl` has `allow` for that.",
    },
  ],
  props: [
    { component: "LinkGuard", rows: guardProps, inherits: renderNote("div") },
    {
      component: "LinkGuardDialog",
      rows: dialogProps,
      inherits: {
        text: "Its className, ref and other props go to the dialog. For those, see Popup in",
        label: "Base UI Alert Dialog",
        href: baseUi("alert-dialog"),
      },
    },
    { component: "labels", rows: labelRows },
    { component: "useLinkGuard()", rows: hookRows },
  ],
  // Closed, there is nothing to see of it, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "Enter", action: "On a link: asks. On Open: opens the address in a new tab." },
    {
      keys: "Tab",
      action: "Moves between the address, if it scrolls, the checkbox and the buttons.",
    },
    { keys: "Escape", action: "Closes the dialog and opens nothing." },
  ],
  accessibility:
    "The links stay ordinary links. The dialog is an alert dialog named by its question. Its description says the host in words, then a warning if there is one, and then the address, which is hard to follow by ear. The focus starts on Cancel and goes back to the link. Open is a link itself. A warning is an icon and words, never only a colour. An address that is too long for its box can be scrolled with the keyboard.",
  motion:
    "Fades and scales in over 150 ms. With reduced motion on, it appears and disappears at once.",
  size: {
    limit: 3300,
    why: "It tells an address in the words of a link from the name of a file, and holds the dialog with its words.",
  },
} as const satisfies Item;
