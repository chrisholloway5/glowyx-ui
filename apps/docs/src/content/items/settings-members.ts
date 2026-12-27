import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-members",
  category: "app-templates",
  family: "settings-workspace",
  title: "Members",
  description: "Who is in the workspace, with roles, open invitations and requests to join.",
  keywords: [
    "members",
    "team members",
    "user management",
    "roles",
    "permissions",
    "invitations",
    "seats",
    "admin",
  ],
  makeItYours: [
    {
      text: "Pass all of it with `actions`. Without `actions` the section says that it is a sample.",
      code: '"use client";\n\n<SettingsMembers\n  me={account.id}\n  team={team}\n  members={members}\n  invitations={invitations}\n  requests={requests}\n  roles={roles}\n  actions={actions}\n/>',
    },
    {
      text: "Each change gets a list of ids, for one person as for forty. Give back those it didn't work for, each with the reason: they go back, and the others are done.",
      code: 'return { ok: true, data: { refused: { [id]: "They approve a plan right now." } } };',
    },
    {
      text: "Who may change whom stands in `settings-members-rules.ts`: there is always an owner, and nobody gives a role above their own. The rules make the page honest and protect nothing, so your server has to ask them again.",
    },
    {
      text: "Put your own roles into `roles`, each with a sentence and a `rank`. From `managingRank` on people change others: 3 is that of Admin.",
    },
    {
      text: "Invite People goes well below it, where the button leads. Or open it in a dialog with `onInvite`.",
      code: "<SettingsMembers onInvite={() => setIsInviting(true)} />",
    },
    {
      text: "Leave out what whoever looks may not know: `twoFactor` of the members, since it tells a thief where to begin, and with `null` the invitations. The section then says nothing of it.",
      code: "<SettingsMembers members={membersFor(account)} invitations={null} />",
    },
    {
      text: "`keptBy` names the directory that keeps a person, such as that of a large company. They are then changed there, and the row says so.",
    },
    {
      text: "Two admins may answer one request. Say who was faster, and the section says it on.",
      code: 'return { ok: true, data: { answeredBy: "Priyanka Venkataraghavan", isLetIn: true } };',
    },
    {
      text: "Give it all members, and it searches and sorts them itself: a few thousand are fine. For more, pass the first page and `paging`. Your server then gets each search, filter, order and page. Pass yourself whole as `me`, since you may stand on another page.",
      code: '<SettingsMembers\n  me={account}\n  members={firstPage}\n  paging={{\n    total: 5001,\n    owners: 2,\n    load: async (query, { signal }) => {\n      const answer = await fetch("/api/members", {\n        method: "POST",\n        body: JSON.stringify(query),\n        signal,\n      });\n      if (!answer.ok) throw new Error("No people");\n      return answer.json();\n    },\n  }}\n/>',
    },
    {
      text: "`owners` says how many active people have the highest role, as nobody can tell the last owner from one page. The section counts on from there after each change.",
    },
  ],
  keyboard: [
    { keys: "Enter", action: "Opens the person whose name has the focus." },
    {
      keys: "Escape",
      action: "Closes them, a menu or a question, and goes back to where it came from.",
    },
  ],
  accessibility:
    "A real table, whose rows are named by the person. Each choice of a role says whose it is. What can't be done stays in the menu with its reason. After a removal the focus goes to the next row, and what was done is said aloud. With little room the same table has two columns, and a row opens the rest in a sheet.",
  motion: "None of its own.",
} as const satisfies Item;
