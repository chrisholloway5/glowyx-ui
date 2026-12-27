import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "settings-profile",
  category: "app-templates",
  family: "settings-you",
  title: "Profile Settings",
  description:
    "Picture, name, short name and a few lines about yourself, beside the card that others see.",
  keywords: [
    "profile page",
    "edit profile",
    "user profile",
    "username",
    "bio",
    "avatar",
    "account settings",
  ],
  makeItYours: [
    {
      text: "Pass what is saved as `profile`, and `onSave`. It gets everything that is in the fields; `picture` is a file, `null` once it was removed, and not there while it stays. `handle` comes in small letters. Without `onSave` the section says that it is a sample.",
      code: '"use client";\n\n<SettingsProfile\n  profile={profile}\n  changed={{ at: profile.changedAt }}\n  onSave={async ({ picture, ...values }) => {\n    if (picture !== undefined) await savePicture(picture);\n    return saveProfile(values);\n  }}\n/>',
    },
    {
      text: 'Return `{ ok: false, errors: { handle: "@ada is taken." } }`, and the words stand at that field; a link goes by `links[0]`. When nothing comes back, everything that was typed stays, and Save can be pressed again.',
    },
    {
      text: '`onCheckHandle` asks your server whether a short name is free: `"free"` or `"taken"`. It is asked once somebody stops typing, and an answer to an older text is dropped. Between the answer and Save somebody else may take the name, so check it there too.',
      code: 'onCheckHandle={async (handle, { signal }) => {\n  const answer = await fetch("/api/handles/" + handle, { signal });\n  return answer.status === 404 ? "free" : "taken";\n}}',
    },
    {
      text: "`handleRestsUntil` closes the short name until that moment, and opens it by itself then. It is for apps in which it can be changed only now and then.",
      code: "<SettingsProfile handleRestsUntil={profile.handleRestsUntil} />",
    },
    {
      text: "Where a company keeps names and pictures in a directory of its own, `managed` closes those fields, and says who keeps them and whom to ask. The others stay open.",
      code: '<SettingsProfile\n  managed={{ by: "Harbour Studio", ask: "Priyanka Venkataraghavan", fields: ["name", "picture", "job"] }}\n/>',
    },
    {
      text: "When `profile` changes while the page is open, such as from another device, each field follows that nobody has typed in, and the links as a whole. What was typed stays, and a line offers the new.",
    },
    {
      text: "Settings Shell looks for the ids `picture` and `handle`, which stand on those two fields: its search leads straight to them.",
    },
    {
      text: "There is no field for age or gender. Ask only for what your app does something with: a field that you leave out of `profile`, such as `handle` or `links`, isn't there either, and neither is it on the card.",
      code: '<SettingsProfile profile={{ picture: null, name: "Ada Berg", nickname: "Ada" }} />',
    },
  ],
  keyboard: [
    { keys: "Enter", action: "In a line of text, saves." },
    { keys: "Tab", action: "Passes the card by, since it only repeats the fields." },
  ],
  accessibility:
    "A region named by its title, with every field named by its label. Whether a short name is free is said once somebody stops typing, and a taken one is an error of its field. The count under “About you” speaks up for the last 20 characters; it never cuts off what was pasted. What a company has closed can still be read and copied, and says who has set it.",
  motion: "Nothing moves by itself.",
} as const satisfies Item;
