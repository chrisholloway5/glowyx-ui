import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-assistant",
  title: "Assistant Settings",
  description: "How the app's assistant behaves: its manner, what it remembers, what it may touch.",
  category: "app-templates",
  family: "settings-you",
  keywords: [
    "ai settings",
    "ai assistant",
    "custom instructions",
    "ai memory",
    "tool permissions",
    "model settings",
    "forget what it knows",
    "ai privacy",
  ],
  makeItYours: [
    {
      text: "Pass what is saved, everything it remembers about whoever looks, and `actions`. Without `actions` the section says that it is a sample.",
      code: '"use client";\n\n<SettingsAssistant\n  settings={saved}\n  memories={memories}\n  models={models}\n  tools={tools}\n  actions={{ save, tryIt, change, forget, forgetAll }}\n/>',
    },
    {
      text: "`save` gets only what has changed, of the tools too. Keep the rest: another tab may have changed it. A second change of the same setting is sent once the first is answered, so that the last press counts. After 20 seconds without an answer the page says so.",
      code: '// { isOn: false }, or { tools: { calendar: "always" } }\nasync function save(change: Partial<AssistantSettings>) {\n  return await saveAssistant(change);\n}',
    },
    {
      text: "A tool that deletes, sends or pays is `isRisky`: “Always” isn't offered for it, whatever was saved. Your server has to hold to that as well, and ask in the chat each time.",
      code: '{ id: "mail", name: "Send mail in your name", text: "Goes to whoever you name.", icon: MailIcon, isRisky: true }',
    },
    {
      text: "Show in `memories` everything that goes into the assistant's head, word for word, and forget it for good. People find out when something is missing here.",
    },
    {
      text: "Write under `chatsText` what is true for your product: who can read the chats, what they are used for, and when they are deleted.",
      code: 'labels={{ chatsText: ["Your chats train no model.", "We delete them after 90 days."] }}',
    },
    {
      text: "`locked` is for a workspace that has turned it off for everybody. The memory stays in reach, since people may want it gone all the same.",
      code: 'locked={{ reason: "Priyanka has turned it off for everybody." }}',
    },
    {
      text: "When a model is switched off, save the one that answers in its place, and say so with `replaced`. The line goes once somebody has chosen another.",
      code: 'replaced={{ name: "Quick 2", by: "quick-3", at: "2026-06-01T00:00:00Z" }}',
    },
    {
      text: "“Try it” asks one question with the words as they are typed, and saves nothing. Pass a `question` that fits your product.",
    },
  ],
  accessibility:
    "Each tool's choice is a group named by the tool. A sentence to take is a button that says whether it is taken. How much room is left in a text is said near the end only. After one thing is forgotten the focus is on the button of the next, and after all of them on the title. The answer of “Try it” is read aloud when it is there.",
  motion: "Nothing moves by itself.",
} as const satisfies Item;
