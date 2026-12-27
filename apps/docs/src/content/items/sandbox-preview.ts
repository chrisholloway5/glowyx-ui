import type { SandboxPageLine, SandboxPreviewLabels, SandboxPreviewOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<SandboxPreviewOwnProps> = {
  title: {
    type: "string",
    required: true,
    description: "What the page is. It stands in the bar and is the name of the frame.",
  },
  html: {
    type: "string",
    description:
      "The page, as HTML. New HTML loads it anew once it hasn't changed for 300 ms, so it may come in pieces.",
  },
  src: {
    type: "string",
    description:
      "The address of a page, in place of html. network doesn't hold for it, and its console stays empty.",
  },
  allow: {
    type: '("scripts" | "forms" | "popups" | "downloads")[]',
    default: '["scripts", "forms"]',
    description:
      "What the page may do. An empty list shows it without its scripts. Forms send to the origins in network alone.",
  },
  network: {
    type: "false | string[]",
    default: "false",
    description:
      'The origins it may load from and send to, such as "https://api.example.com". Paths and wildcards are not kept.',
  },
  device: {
    type: '"full" | "tablet" | "phone"',
    description:
      "How wide the page is: as wide as there is room, 768 or 390px. Where there is less room it is drawn smaller, not cut off.",
  },
  defaultDevice: {
    type: '"full" | "tablet" | "phone"',
    default: '"full"',
    description: "The width at the start, while people choose it themselves.",
  },
  onDeviceChange: {
    type: "(device) => void",
    description: "Called when somebody chooses another width.",
  },
  autoRun: {
    type: "boolean",
    default: "true",
    description: "false waits for a press on Run, also after new HTML.",
  },
  reloadKey: { type: "string | number", description: "Another value loads the page anew." },
  variant: {
    type: '"framed" | "plain"',
    default: '"framed"',
    description: "A card, or no line around it all.",
  },
  onMessage: {
    type: "(data: unknown) => void",
    description:
      "Called with what the page sends to its parent with postMessage. A stranger wrote it, so check it first.",
  },
  onError: {
    type: "(error: SandboxPageLine) => void",
    description: "Called with each error in the page, such as to hand it back to the model.",
  },
  labels: {
    type: "Partial<SandboxPreviewLabels>",
    description: "The words it writes itself, for a page in another language.",
  },
};

const line: PropDocs<SandboxPageLine> = {
  level: {
    type: '"log" | "info" | "warn" | "error" | "blocked"',
    required: true,
    description:
      "What kind of line it is. blocked is an address that the page may not reach, or a step in the history.",
  },
  text: { type: "string", required: true, description: "What it says, 2,000 signs at most." },
  line: { type: "number", description: "The line in your HTML where an error was, from 1." },
  column: { type: "number", description: "The place in that line, from 1." },
};

const labels: PropDocs<SandboxPreviewLabels> = {
  run: { type: "string", default: '"Run"', description: "Starts the page." },
  stop: { type: "string", default: '"Stop"', description: "Takes the page out of its frame." },
  reload: { type: "string", default: '"Reload"', description: "Starts it from the beginning." },
  loaded: {
    type: "string",
    default: '"The page has loaded"',
    description: "For screen readers, after a press on Run or Reload.",
  },
  width: { type: "string", default: '"Width"', description: "The name of the three widths." },
  full: { type: "string", default: '"Full width"', description: "The first width." },
  tablet: { type: "string", default: '"Tablet"', description: "The second width." },
  phone: { type: "string", default: '"Phone"', description: "The third width." },
  skip: {
    type: "string",
    default: '"Skip the preview"',
    description: "A button before the frame, seen while it has the focus.",
  },
  end: {
    type: "string",
    default: '"End of the preview"',
    description: "Where that button leads, for screen readers.",
  },
  console: { type: "string", default: '"Console"', description: "Opens the console." },
  errors: {
    type: "(count: number) => string",
    default: "2 errors",
    description: "On the console's button.",
  },
  empty: {
    type: "string",
    default: '"Nothing yet"',
    description: "In a console without a line.",
  },
  error: {
    type: "string",
    default: '"Error"',
    description: "Before an error, for screen readers.",
  },
  warning: {
    type: "string",
    default: '"Warning"',
    description: "Before a warning, for screen readers.",
  },
  blocked: {
    type: "(address: string) => string",
    default: "Blocked: https://example.com",
    description: "For an address that the page may not reach.",
  },
  left: {
    type: "string",
    default: '"The page tried to go elsewhere. Reload it to get it back"',
    description: "In the console, when it tried to lead its frame away.",
  },
  silent: {
    type: "string",
    default: '"The page’s scripts can’t run here: this site’s own content policy forbids them"',
    description: "In the console, when nothing is heard of the page's scripts.",
  },
};

const div = {
  text: "Also takes the props of a div element. See",
  label: "MDN",
  href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
} as const;

export default {
  kind: "component",
  id: "sandbox-preview",
  title: "Sandbox Preview",
  description: "Runs a page the assistant wrote in a closed frame, with reload, widths and errors.",
  category: "ai",
  keywords: ["iframe", "artifact", "playground", "live preview", "generated page", "html", "csp"],
  imports: ["SandboxPreview"],
  usage: '<SandboxPreview title="Greeting" html="<h1>Hello</h1>" />',
  examples: [
    "sandbox-preview-basic",
    "sandbox-preview-errors",
    "sandbox-preview-press-to-run",
    "sandbox-preview-allowed-origin",
  ],
  exampleTitles: {
    "sandbox-preview-errors": "A page with an error, to hand back to the model",
    "sandbox-preview-press-to-run": "Nothing starts by itself",
    "sandbox-preview-allowed-origin": "One address that it may reach",
  },
  notes: [
    {
      id: "closed",
      title: "What the page can't do",
      text: "It has an origin of its own that is nobody's: your page, your cookies and your storage are out of its reach, and there is no prop that opens them. A content policy lets it load and send nothing, but to the origins in `network`, and it can't lead its frame elsewhere. It doesn't learn the address of your page, so the addresses in it have to be whole: `/logo.png` leads nowhere. What it asks of `localStorage` goes to a stand-in in memory, which is empty after a reload. A page from `src` has the closed origin alone: it may use the network, and nothing holds back its focus.",
    },
    {
      id: "open-origins",
      title: "What an origin in network gets",
      text: "Everything that the page knows, and more. Firefox and Safari send the reader's cookies along to an origin on your own domain, so a page could do things there in the reader's name: never list your own site. Safari can also tell a listed origin the whole address of your page, and Firefox its origin.",
    },
    {
      id: "focus-and-history",
      title: "Focus and history",
      text: "Many pages set the focus as soon as they load. In here that waits until somebody is in the page, or it would take the focus from whoever is writing in yours. `history.back()` does nothing but a line in the console, as it would lead your whole tab back in Firefox and Safari.",
    },
    {
      id: "no-vault",
      title: "It isn't a vault",
      text: "Don't put a secret into the page. What it knows it can still show to people and ask them to pass on, and with `popups` it can carry it away in an address. Browsers have ways out that a content policy doesn't close, such as WebRTC. A page that means harm can also find a way to lead your tab back in Firefox and Safari, and in Firefox to take the focus and to scroll your page. Treat what `onMessage` brings as you would a form that a stranger has sent.",
    },
    {
      id: "endless-loop",
      title: "A page that never ends",
      text: "A frame may share a thread with your page, and then an endless loop in it stops both, and no button can help. For pages that nobody has looked at, wait for a press with `autoRun={false}`, or serve them from another domain with `src`.",
      code: '<SandboxPreview title="Night sky" html={html} autoRun={false} />',
    },
    {
      id: "safari",
      title: "Errors in Safari",
      text: "Safari tells a closed frame no more of an error in a script than “Script error.”: neither its text nor its line. Other browsers give both. What the page writes with `console.error` arrives everywhere.",
    },
    {
      id: "your-policy",
      title: "If your site has a strict content policy",
      text: "A page from `html` is under your site's policy too. One without `'unsafe-inline'` for scripts keeps the page's scripts from running, and the console says so. Then serve the page from another domain and give its address to `src`.",
    },
    {
      id: "parts",
      title: "Parts of your own",
      text: "Without children it has a bar, the page and a console. Give it the parts yourself to leave one out, to add a button to the bar or to open the console at the start.",
      code: '<SandboxPreview title="Water counter" html={html}>\n  <SandboxPreviewBar>\n    <CopyButton value={html} />\n  </SandboxPreviewBar>\n  <SandboxPreviewFrame className="basis-96" />\n</SandboxPreview>',
    },
  ],
  props: [
    { component: "SandboxPreview", rows, inherits: div },
    {
      component: "SandboxPreviewBar",
      rows: {
        children: { type: "ReactNode", description: "Comes last in the bar, such as a button." },
      },
      inherits: div,
    },
    {
      component: "SandboxPreviewFrame",
      rows: {
        className: {
          type: "string",
          description:
            "Your classes. basis-96 makes it 384px high where the preview has no height of its own.",
        },
      },
      inherits: div,
    },
    {
      component: "SandboxPreviewConsole",
      rows: {
        defaultOpen: {
          type: "boolean",
          default: "false",
          description: "Whether it is open at the start.",
        },
      },
      inherits: {
        text: "Also takes the props of a Collapsible but children. See",
        label: "Collapsible",
        href: "/docs/components/collapsible/",
      },
    },
    { component: "SandboxPageLine", rows: line },
    { component: "SandboxPreviewLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["framed", "plain"],
      device: ["full", "tablet", "phone"],
      state: ["idle", "running"],
    },
  },
  size: {
    limit: 4_600,
    why: "It writes the document around the page with its content policy, and listens to its console.",
  },
  exceptions: [
    {
      check: "console",
      example: "sandbox-preview-errors",
      why: "The page in the frame writes a line and breaks on purpose, to show both in the console under it.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the bar, into the page, and out of it to the console." },
    { keys: "Enter", action: "On Skip the preview: passes the page by." },
    { keys: "Arrow keys", action: "Choose a width, and scroll the console." },
  ],
  accessibility:
    "The frame is named by its title. A button before it, seen while it has the focus, passes the page by. The widths are a radio group, and a press on Run or Reload is followed by a word once the page is there. Errors are counted in words on the console's button, and each says that it is one. Whether the page itself can be used by everybody is up to whoever wrote it, here the model: ask it for that too.",
  motion: "The console opens as a Collapsible does, and is there at once with reduced motion.",
} as const satisfies Item;
