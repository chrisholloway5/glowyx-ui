import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "contact-project",
  category: "website-templates",
  family: "contact-forms",
  trades: ["agency", "building"],
  title: "Contact: About a Project",
  description: "An enquiry with services, dates, budget and files, for those who sell their work.",
  keywords: [
    "project enquiry",
    "request a quote",
    "brief",
    "budget",
    "contact form",
    "hire me",
    "estimate",
  ],
  makeItYours: [
    {
      text: "The form sends nothing yet, and its answer says so. In `contact-project-form.tsx`, put your request into `send` and your upload into `store`, and take the note on the sample out at the end of the file. `files` holds what `store` gave for each file:",
      code: 'const send: MessageFormSend = async (values, { signal }) => {\n  const answer = await fetch("/api/enquiries", {\n    method: "POST",\n    body: JSON.stringify(values),\n    signal,\n  });\n  if (!answer.ok) return { message: "That didn\'t work. Write to us, or try again." };\n};',
    },
    {
      text: "What you do, the answers about time and the steps of the budget stand in `services`, `times` and `budget`, in `contact-project-data.tsx`. The budget is written as money in the language of `locale`, and “I don't know yet” comes with it. An empty list or `null` leaves its question out.",
    },
    {
      text: "Name the steps after the button as they really are. A free visit, a price that holds for 30 days: people will take you at your word.",
    },
    {
      text: "What people wrote is kept in their browser for a week, without name, address and files, and offered when they come back. Another form of this kind on your site needs another `key` in `useDraft`.",
    },
    {
      text: "The section runs on the server, and only the form in the browser. From a page on the server, pass `labels` that are texts, and change those that are functions in the data file. In a client component, `form` takes the same form with a request of its own:",
      code: "<ContactProject form={<ContactProjectForm {...questions} onSend={send} upload={store} />} />",
    },
  ],
  accessibility:
    "A section named by its title. The form is named “Send the enquiry”, and its parts are groups with headings as their names. After a press on the button with something missing, the focus goes to a list of what it is, with a link to each question. A file that is on its way or has failed never holds the form back: the answer names it. On a phone a line says how many parts are filled in. It changes when a part is left, and isn't read out. Once the enquiry has come, the focus goes to the title that says so.",
} as const satisfies Item;
