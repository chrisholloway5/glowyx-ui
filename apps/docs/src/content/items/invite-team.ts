import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "invite-team",
  category: "app-templates",
  family: "invites",
  title: "Invite People",
  description: "Many addresses at once with a role, or a link to share, on a page or in a dialog.",
  keywords: [
    "invite team",
    "invite members",
    "invite users",
    "share link",
    "bulk invite",
    "seats",
    "onboarding step",
  ],
  makeItYours: [
    {
      text: "Pass `team` with the addresses that are in it or invited already, and `actions`. Without `actions` the section says that it is a sample.",
      code: '"use client";\n\n<InviteTeam\n  team={team}\n  roles={roles}\n  actions={{ send, makeLink, endLink }}\n/>',
    },
    {
      text: "`send` gets only the addresses that can go out. Give back the ones that didn't, each with the reason: they stay in the field, and the others are gone.",
      code: 'return { ok: true, data: { refused: { "mara@example.com": "This mailbox is full" } } };',
    },
    {
      text: "Pass only the roles that whoever invites may give. Your server has to ask that again, and to look at the seats as well.",
    },
    {
      text: "In a dialog, or as a step of setting up, take the cards away. `onLater` adds the button that skips it.",
      code: '<ResponsiveDialogContent>\n  <InviteTeam layout="plain" linkDays={null} onLater={close} />\n</ResponsiveDialogContent>',
    },
    {
      text: "`seats` and `seatPrice` say what more people cost, before anything is sent. `used` counts those who are in, and each open invitation holds a seat beside them. Pass `seats: null` where nobody counts them.",
    },
    {
      text: "The link lets in whoever has it, so it ends, and only so many can come by it. `linkDays={null}` offers none, for a company that lets in only people it knows.",
    },
    {
      text: "`locked` closes the form with a reason, such as an address that isn't confirmed.",
      code: '<InviteTeam locked={{ reason: "Confirm your own address first." }} />',
    },
  ],
  keyboard: [
    {
      keys: "Enter or ,",
      action: "Makes a tag of what is typed. In an empty field, Enter sends the invitations.",
    },
    {
      keys: "Backspace",
      action: "In an empty field, goes to the last tag. A second time removes it.",
    },
  ],
  accessibility:
    "The hint of the field says how addresses are parted. A pasted list is said once, with the number of those that have a problem. Each tag can be changed and removed with the keyboard and says its reason. What more seats cost is said when it changes. After sending the focus is back in the field, and it is said what went out.",
  motion: "Nothing moves by itself.",
} as const satisfies Item;
