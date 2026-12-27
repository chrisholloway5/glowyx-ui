import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "status-page",
  title: "Status Page",
  description: "Does it work right now? One line, then services, ninety days and incidents.",
  category: "website-templates",
  family: "service-state",
  keywords: ["service status", "uptime page", "incident history", "outage", "maintenance"],
  makeItYours: [
    {
      text: "Give it `groups`, `incidents`, `planned` and `updatedAt` from your server. The line at the top is worked out by `overallOf` in `status-page-rules.ts` and can't be set by hand: an open incident keeps it from saying that all works. What you leave out beside your own `groups` isn't shown; an empty list of `incidents` says that there were none.",
    },
    {
      text: "Pass `refresh` and it asks every minute while the page is looked at, and at once when somebody comes back to it. Answer with `groups`, `incidents`, `updatedAt` and, if you like, `planned`. After five minutes without news, or `staleAfter`, the line says that nobody knows how it is now, and when it last heard.",
      code: '<StatusPage\n  groups={status.groups}\n  incidents={status.incidents}\n  planned={status.planned}\n  updatedAt={status.updatedAt}\n  refresh={(signal) => fetch("/status.json", { signal }).then((answer) => answer.json())}\n  subscribe={<SubscribeForm />}\n/>',
    },
    {
      text: "Without `updatedAt` and without `refresh` the page can't know that its figures are old. Give `updatedAt` as the moment your server last looked, and not as the one at which the page was drawn.",
    },
    {
      text: "Shares are cut off and never rounded up: 99.996 reads 99.99%.",
    },
    {
      text: "Planned work shows until it is over, and says when it is going on. Host the page apart from your app, or it is down when your app is.",
    },
  ],
  accessibility:
    "The answer is a status that speaks only when it changes. Each state has a shape and a word, not a colour alone. The days of a service are reached with the arrow keys. All is in the HTML, and incidents that are over unfold without any script. When an incident goes that has the focus, the focus goes to the heading above it.",
} as const satisfies Item;
