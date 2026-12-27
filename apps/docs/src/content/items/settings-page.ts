import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-page",
  category: "app-templates",
  family: "settings-frame",
  title: "Settings on One Page",
  description: "Every setting of a small product on one page, with jump links and one Save bar.",
  keywords: [
    "settings",
    "preferences",
    "options",
    "save bar",
    "unsaved changes",
    "table of contents",
    "danger zone",
  ],
  makeItYours: [
    {
      text: "The page is made from `sections` in the data file. A setting has a `kind`: text, email, url, tel, area, number, time, switch, select, choice or several. Up to twenty settings read well on one page. For more, give each group a page of its own.",
      code: `{
  name: "pause",
  kind: "number",
  label: "Pause between two bookings",
  min: 0,
  max: 120,
}`,
    },
    {
      text: "`onSave` gets only what was changed, so that two people who save different settings don't undo each other. Return `{ ok: false, message }` to say why nothing was saved, or `errors` to say it at the settings themselves. A promise that is rejected with an Error says no as well.",
      code: `async function save(changes) {
  const answer = await fetch("/api/settings", {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
  if (answer.status === 422) return { ok: false, errors: { address: "This address is taken." } };
  if (!answer.ok) return { ok: false };
}`,
    },
    {
      text: "Hand in new `values` when somebody else has saved, with their name in `changedBy`. What this person hasn't touched is up to date at once, a note says what that was, and a setting that both have changed shows both. What comes back after a save of one's own is no news, also where the server has trimmed it.",
    },
    {
      text: "`onDelete` runs after the question, and the question stays open when it says no. Whoever sits at a computer that was left open can type the word as well, so let your server ask who is there: `useStepUp` puts that question over this one.",
      code: 'const protect = useStepUp();\n\n<SettingsPage onDelete={() => protect(removePage, { action: "delete the page" })} />',
    },
    {
      text: "`locked` at a setting says why it can't be changed, and `locked` of the page says it for all of them. Then there is no bar.",
    },
    {
      text: "Pass `router`, Next.js's `useRouter()` as it is, and links of your app ask as well before anybody leaves with changes.",
      code: "<SettingsPage values={values} onSave={save} router={useRouter()} />",
    },
    {
      text: "If a header sticks at the top of your app, say how high it is. The row of links then sticks below it, and no heading that somebody jumps to is covered.",
      lang: "css",
      code: ":root {\n  --glowyx-sticky-top: 4rem;\n}",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the links to the sections, the settings and the bar." },
    { keys: "Enter", action: "On a link jumps to its section, and in a text field saves." },
    { keys: "Ctrl+S or ⌘S", action: "Saves, wherever the focus is." },
  ],
  accessibility:
    'The links are a landmark named "On this page", with the section that is read marked in it and a word at each one with changes. Each section is a region named by its heading. The bar is said once when it comes, takes no focus, and never covers the field that has it. If something is wrong, Save moves the focus to the first such setting, and "Show" in the bar leads there again. What can\'t be taken back asks first, and has a word typed.',
  motion:
    "The Save bar comes from the bottom edge and leaves there. With reduced motion it is simply there.",
} as const satisfies Item;
