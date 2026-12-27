import type { UseScriptOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const optionRows: PropDocs<Required<UseScriptOptions>> = {
  id: {
    type: "string",
    description: "The tag's id. Some scripts look for their own tag by it.",
  },
  nonce: {
    type: "string",
    description: "The tag's nonce, for a page under a content security policy.",
  },
  integrity: {
    type: "string",
    description: "The tag's integrity, so that the browser checks the file before it runs.",
  },
  crossOrigin: {
    type: '"anonymous" | "use-credentials"',
    description: "How the tag asks for the file from another site.",
  },
  module: {
    type: "boolean",
    default: "false",
    description: 'Loads it as a module: `type="module"`.',
  },
  attributes: {
    type: "Record<string, string>",
    description: "Other attributes for the tag, such as `data-website-id`.",
  },
  isReady: {
    type: "() => boolean",
    description:
      "Asked after the script has loaded, for one that finishes later, such as a map that calls you back. It is asked every 50 ms, ten seconds long, and an error in it counts as not yet; if it never says yes, the status is `error`. Without it the script is ready when it has loaded.",
  },
};

export default {
  kind: "hook",
  id: "use-script",
  title: "useScript",
  description: "Loads somebody else's script once, when it is allowed, and says when it is ready.",
  category: "hooks",
  keywords: [
    "load script",
    "third party script",
    "google maps script",
    "payment field script",
    "consent script",
    "script onload",
    "embed widget",
  ],
  imports: ["useScript"],
  usage:
    'export function PaymentField() {\n  const status = useScript("https://pay.example.com/field.js");\n\n  if (status === "error") return <p>The payment field can’t be shown.</p>;\n  return <div className="min-h-24" aria-busy={status === "loading"} />;\n}',
  clientUsage: true,
  examples: ["use-script-basic", "use-script-consent", "use-script-blocked"],
  exampleTitles: {
    "use-script-basic": "A widget after a press",
    "use-script-consent": "Only once it is allowed",
    "use-script-blocked": "What to show when it fails",
  },
  notes: [
    {
      id: "one-tag",
      title: "One tag for the whole page",
      text: "What is known of each address is kept beside the page's own list of scripts. Two components that need the same script share one tag, and one that mounts later is ready at once, though the load event has long passed. A tag that was already in the HTML is taken over too.",
    },
    {
      id: "order",
      title: "The order of two scripts isn't kept",
      text: "A script that needs another must wait for it. Give the second `null` until the first is ready:",
      code: 'const first = useScript("https://a.example.com/lib.js");\nconst second = useScript(first === "ready" ? "https://b.example.com/widget.js" : null);',
    },
    {
      id: "blockers",
      title: "Blockers make error common",
      text: "Ad blockers, content security policies and offline readers stop scripts often. Draw something useful in place of the widget: a form that works without it, a link to the same page on the script's own site, or a plain description of what it would have shown.",
    },
    {
      id: "unmount",
      title: "Unmounting leaves the tag",
      text: "A script can't be undone, only its tag, so the tag and its state stay when the component goes. Setting the address back to `null` stops nothing that has run: after consent is withdrawn the page must be loaded anew, and the page says so. A script that failed is taken away, so that mounting again tries again.",
    },
    {
      id: "next",
      title: "Scripts of the whole site",
      text: "Next.js has a component of its own for scripts that belong to the whole site, such as analytics. This hook is for a widget that one page needs: a map, a payment field, a booking calendar.",
    },
  ],
  signature: "useScript(src: string | null, options?: UseScriptOptions): ScriptStatus",
  parameters: {
    src: {
      type: "string | null",
      description: "The address of the script. `null` waits, for consent or for a press.",
    },
    "options.id": optionRows.id,
    "options.nonce": optionRows.nonce,
    "options.integrity": optionRows.integrity,
    "options.crossOrigin": optionRows.crossOrigin,
    "options.module": optionRows.module,
    "options.attributes": optionRows.attributes,
    "options.isReady": optionRows.isReady,
  },
  returns: {
    type: "ScriptStatus",
    description:
      "`idle` without an address, `loading` while the script loads, `ready` when it is, `error` when it failed or never finished. On a server it is `loading`, or `idle` for `null`.",
  },
  accessibility:
    "Keep room for what the script will draw, so that nothing jumps, and say what is happening in its place: a skeleton with `aria-busy`, or a status message. Somebody else's widget is part of your page.",
} as const satisfies Item;
