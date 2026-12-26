import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "form-create",
  category: "app-templates",
  family: "work-forms",
  title: "Create Form",
  description: "A form page in sections, each with its explanation beside the fields, then Create.",
  keywords: ["create", "new", "add", "form", "sections", "preview", "draft"],
  makeItYours: [
    {
      text: "The words, the halls and what the form begins with are in the data file. Leave `values` empty there for a form that begins empty. The fields themselves are in `form-create-fields.tsx`: change them there, and what the preview shows of them beside it.",
    },
    {
      text: "`onCreate` gets the values and the pictures. Answer with the address of the new page. Reject with an Error to say why it didn't work, or name the fields that your server refuses. An answer of `{ ok: false, message, errors }` does the same. Nothing that was filled in is lost.",
      code: `async function create(values, pictures) {
  const answer = await fetch("/api/events", {
    method: "POST",
    body: JSON.stringify({ ...values, pictures: pictures.map((one) => one.value) }),
  });
  if (answer.status === 409) throw { fields: { hall: "The hall is taken on this day." } };
  if (!answer.ok) throw new Error("The server didn't answer. Try again.");
  return { href: (await answer.json()).href };
}`,
    },
    {
      text: "`draftKey` keeps what is typed on this device and offers it the next time, without filling it in unasked. The pictures aren't kept.",
      code: '<FormCreate draftKey="event-new" onCreate={create} />',
    },
    {
      text: "With `mayCreate={false}` people can only save a draft, and a line says who creates the event. Without `onSaveDraft` there is no button for that. Without `onUpload` the pictures aren't sent before the event is: `onCreate` gets them as files.",
    },
    {
      text: "If a header sticks at the top of your app, say how high it is, so that the preview stops below it.",
      lang: "css",
      code: ":root {\n  --glowyx-sticky-top: 4rem;\n}",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the fields in their order, and then to the buttons." },
    { keys: "Enter", action: "In a field of one line creates, as the button does." },
    {
      keys: "Alt+Down",
      action: "On a day opens the calendar, and on a row of a list its choices.",
    },
  ],
  accessibility:
    'Each section is a region named by its heading, with its explanation tied to it. Create is never greyed out: with gaps it moves the focus to a list of what is missing, with a link to each field. Fields that may stay empty say "optional", so that the others need no star. The preview is a region of that name and isn\'t read out while somebody types. The bar comes last and never covers the field that has the focus.',
  motion: "Nothing moves by itself. A picture's bar fills while it is sent.",
} as const satisfies Item;
