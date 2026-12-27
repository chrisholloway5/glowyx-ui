import type { UsePlatformReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UsePlatformReturn> = {
  system: {
    type: '"windows" | "macos" | "linux" | "chromeos" | "android" | "ios" | "unknown" | null',
    description:
      "The visitor's system. `unknown` is a rarer one, or a robot. `null` on a server and while its page wakes up, unless `server` tells it.",
  },
  isApple: {
    type: "boolean",
    description: "A Mac, an iPhone or an iPad: their shortcuts have ⌘ in place of Ctrl.",
  },
  isMobile: {
    type: "boolean",
    description: "Android, or an iPhone or iPad.",
  },
};

export default {
  kind: "hook",
  id: "use-platform",
  title: "usePlatform",
  description: "Tells which system the visitor uses, to put the right download first.",
  category: "hooks",
  keywords: [
    "user agent",
    "operating system",
    "windows mac linux",
    "detect os",
    "download button",
    "command key",
    "mobile or desktop",
    "chromebook",
  ],
  imports: ["Button", "usePlatform"],
  usage: `const files = {
  windows: { name: "Windows", href: "/app.exe" },
  macos: { name: "Mac", href: "/app.dmg" },
};

export function Download() {
  const { system } = usePlatform();
  // On a server, on a phone and on a rarer system: the page with all of them.
  const file = system === "windows" || system === "macos" ? files[system] : null;

  return (
    <Button nativeButton={false} render={<a href={file?.href ?? "/downloads"} />}>
      {file ? "Download for " + file.name : "All downloads"}
    </Button>
  );
}`,
  clientUsage: true,
  examples: ["use-platform-basic", "use-platform-keys"],
  exampleTitles: {
    "use-platform-basic": "The right download first",
    "use-platform-keys": "⌘ or Ctrl",
  },
  notes: [
    {
      id: "a-guess",
      title: "What the browser says",
      text: "People can change it, and a phone that asks for the desktop page says that it is a computer. So offer the other downloads too. Never use it to find out what a browser can do: ask for the function itself. For a finger or a mouse there is `useInputKind`, for the width `useBreakpoint`.",
    },
    {
      id: "server",
      title: "On a server",
      text: "A server knows the system only from the header of the request. Give its text to a client component, and the first render has the answer already. Without it `system` is `null` at first, so draw something that suits everybody.",
      code: `const userAgent = (await headers()).get("user-agent") ?? undefined;
return <Download userAgent={userAgent} />; // usePlatform({ server: userAgent })`,
    },
    {
      id: "platform-of",
      title: "platformOf",
      text: "Makes the name of a system of such a text, for a list of the devices that somebody is signed in with. It can't tell an iPad, which says that it is a Mac; the hook asks for its touch screen.",
      code: `platformOf(session.userAgent); // "android"`,
    },
  ],
  signature: "usePlatform(options?: UsePlatformOptions): UsePlatformReturn",
  parameters: {
    "options.server": {
      type: "string",
      description:
        "What a server knows, for the first render: the text of the request's `User-Agent` header, or what `platformOf` made of it.",
    },
  },
  returns: {
    type: "UsePlatformReturn",
    description: "The system, in the same object in every render.",
    rows,
  },
  accessibility:
    "It has no look of its own. Name the system in the words of the link, not only with its logo.",
} as const satisfies Item;
