import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-shell",
  category: "app-templates",
  family: "settings-frame",
  title: "Settings Shell",
  description:
    "The frame of a settings area: grouped pages, a search, and a list of its own on phones.",
  keywords: [
    "settings page",
    "settings layout",
    "preferences",
    "account settings",
    "settings navigation",
    "settings search",
    "admin settings",
  ],
  makeItYours: [
    {
      text: 'Put it into the layout of your settings, in a file with "use client" and inside the page\'s `main`, and give it the address of the open page. Its title, its line and whom it is for come from the list of pages.',
      code: '"use client";\n\nimport { usePathname, useRouter } from "next/navigation";\n\nexport function Frame({ children }: { children: ReactNode }) {\n  return (\n    <SettingsShell path={usePathname()} router={useRouter()}>\n      {children}\n    </SettingsShell>\n  );\n}',
    },
    {
      text: "All pages stand once, as `groups` in `settings-shell-data.tsx`. The column, the list at `/settings` and the search are made from that list. `/settings` is a page of its own: on a phone it is the way in, and each page leads back to it.",
    },
    {
      text: "`places` are the single settings of a page, for the search. The `id` is that of the panel or the row on the page, and `words` what else people call it. Whoever follows a hit lands on that panel, which is lit up for a moment, also when the page was still loading.",
      code: '{ label: "Light or dark", id: "theme", words: "theme mode night" }\n\n<SettingsForm id="theme" …>',
    },
    {
      text: "`scope` says whom a change is for, and stands above the title of every page of the group. Write the number of people there: whoever looks after 400 of them should see it before they press Save.",
    },
    {
      text: "`right` on a page says who may open it, and `rights` what the person may. With `ask` the page stays in the list with a lock and says whom to write to; without it, it is left out. The page itself still has to ask on the server.",
      code: '<SettingsShell rights={session.rights} keeper={{ name: "Ada Berg", href: "mailto:ada.berg@example.com" }} />',
    },
    {
      text: "`marks` puts a word beside a page that needs somebody, by its address. Take it away as soon as it is done.",
      code: '<SettingsShell marks={{ "/settings/billing": "Card refused" }} />',
    },
    {
      text: 'Panels with a Save button of their own ask before somebody leaves with changes. Give them `save="bar"`, and one bar at the foot of the page saves them all; the frame brings it along. Links and closing the tab are held back; Back inside an app only where its router has `block`, which Next.js\'s has not.',
    },
    {
      text: "Inside an app's frame that has room at its edges already, pass `gutter={0}`, and `leave={null}` where the app's own navigation is in sight.",
    },
    {
      text: "Until you put your own page into it, it shows a sample that saves nothing. Delete `settings-shell-sample.tsx` and `samplePage` then.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Stops first at a link that skips the list of pages." },
    { keys: "Enter", action: "In the search, opens the first hit." },
    { keys: "Escape", action: "In the search, takes the words away." },
  ],
  accessibility:
    'A navigation named "Settings" with a heading or a label for each group, and the open page marked. The search says how many settings it has found once somebody stops typing. After a link the focus goes to the title of the new page, or to the panel that was looked for. A page that isn\'t saved, one that is closed and one that needs somebody say so in words and not only by a mark.',
  motion: "Nothing moves by itself. The bar at the foot comes up with the first change.",
} as const satisfies Item;
