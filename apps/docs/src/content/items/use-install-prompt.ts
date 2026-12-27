import type { UseInstallPromptReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseInstallPromptReturn> = {
  status: {
    type: '"unavailable" | "ready" | "asking" | "installed"',
    description:
      '`"ready"` when the browser offers to install the app, `"asking"` while its question is open, `"installed"` after a yes and in the app\'s own window. `"unavailable"` otherwise, and on a server.',
  },
  install: {
    type: "() => Promise<boolean>",
    description:
      "Opens the browser's question. Resolves with whether people said yes, and never rejects. One function for all components.",
  },
};

export default {
  kind: "hook",
  id: "use-install-prompt",
  title: "useInstallPrompt",
  description: "Offers to install a web app at a moment of your choice, not the browser's.",
  category: "hooks",
  keywords: [
    "pwa",
    "beforeinstallprompt",
    "add to home screen",
    "install app",
    "appinstalled",
    "standalone",
  ],
  imports: ["Button", "useInstallPrompt"],
  usage: `export function Install() {
  const { status, install } = useInstallPrompt();

  if (status !== "ready" && status !== "asking") return null;
  return (
    <Button loading={status === "asking"} onClick={install}>
      Install the app
    </Button>
  );
}`,
  clientUsage: true,
  examples: ["use-install-prompt-basic", "use-install-prompt-menu"],
  exampleTitles: {
    "use-install-prompt-basic": "A card that offers it",
    "use-install-prompt-menu": "In a menu",
  },
  notes: [
    {
      id: "early",
      title: "Load it early",
      text: "The browser makes its offer once, soon after the page has loaded, and the hook listens from the moment its module is there. When only a page further on uses it, such as the settings, and its code is loaded with that page, the offer is missed. Use the hook in your root layout as well then.",
    },
    {
      id: "no-offer",
      title: "Browsers without an offer",
      text: 'Some browsers never offer it to a page, those on an iPhone among them, and none does before your site has a manifest and is served over HTTPS. The status stays `"unavailable"`, so say there how people install it by the browser\'s own menu.',
    },
    {
      id: "one-use",
      title: "One offer, one question",
      text: 'After a no the status is `"unavailable"` until the browser offers it again, which may take days. When `install()` was called outside of a press, the browser asks nothing and the offer stays.',
    },
    {
      id: "own-bar",
      title: "The browser's own bar",
      text: "Some browsers show an install bar by themselves. While a component with the hook is on the page they don't, so show your own offer somewhere. Without such a component the browser does what it always does: loading the hook alone changes nothing.",
    },
  ],
  signature: "useInstallPrompt(): UseInstallPromptReturn",
  parameters: {},
  returns: {
    type: "UseInstallPromptReturn",
    description: "What the browser offers, the same for all components on the page.",
    rows,
  },
  accessibility:
    "The question belongs to the browser, which moves the focus there and back. Keep the offer a button that people may pass by: nothing should cover the page or come back after a no.",
} as const satisfies Item;
