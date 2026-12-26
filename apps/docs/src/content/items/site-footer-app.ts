import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "site-footer-app",
  category: "website-templates",
  family: "site-footers-special",
  title: "Product Footer",
  description:
    "A slim row under a web app: how the service is, what version is running, help, and light or dark.",
  keywords: [
    "footer",
    "app footer",
    "status bar",
    "service status",
    "uptime",
    "version",
    "theme switch",
    "dashboard",
  ],
  makeItYours: [
    {
      text: "Give `onCheck` a function that asks how your service is, from a file that begins with “use client”. It is asked once the row is seen, then every five minutes, and never in a hidden tab. What it throws, or doesn't answer within ten seconds, is shown as unknown and never as working:",
      code: '<SiteFooterApp\n  statusHref="https://status.example.com"\n  onCheck={async ({ signal }) => {\n    const reply = await fetch("/api/state", { signal });\n    if (!reply.ok) throw new Error("The state could not be read");\n    return (await reply.json()).state; // working, slow, broken or planned\n  }}\n/>',
    },
    {
      text: "If your server knows the state as it sends the page, pass it as `state`, and people without scripts see it too. Ask a service that doesn't run where your app runs: one that breaks together with it can't say so.",
    },
    {
      text: "Pass what was chosen and what changes it, here from Glowyx UI's own `useTheme`. Until your app knows the choice no button is marked, so none is marked wrongly. `theme={null}` leaves the switch out:",
      code: '"use client";\n\nimport { useTheme } from "glowyx-ui";\nimport { SiteFooterApp } from "@/components/site-footer-app/site-footer-app";\n\nexport function AppFooter() {\n  const { mode, setMode } = useTheme();\n  return <SiteFooterApp theme={mode} onThemeChange={setMode} />;\n}',
    },
    {
      text: "`version` and `region` are what your support asks for. Take them from your build, such as from a variable that it sets. The button copies both with the name of the browser. An empty text leaves one out.",
    },
    {
      text: "Two to four links have room in the row. `null` as `statusHref` and an empty list as `links` leave those parts out.",
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes through the state, the version, the links and the switch, as they stand in the row.",
    },
    { keys: "Arrow keys in the switch", action: "Choose light, dark or as the system." },
  ],
  accessibility:
    "It is the page's footer, so put it after `main`. Each state has a sign of its own shape and is said in words, so it isn't told by a colour alone. A new state is read out only when something breaks: that all is well again, or slower, interrupts nobody. The three signs of the switch have names, and the one that is on is marked by its ground and to a screen reader.",
  motion:
    "Only the mark of the switch slides to what was chosen, and with reduced motion it jumps there.",
} as const satisfies Item;
