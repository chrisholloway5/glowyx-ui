import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "contact-split",
  category: "website-templates",
  family: "contact-forms",
  title: "Contact Form and Facts",
  description: "The ways to reach you on one side, and a form on the other.",
  keywords: ["contact", "contact form", "address", "phone", "email", "support", "get in touch"],
  makeItYours: [
    {
      text: "The form sends nothing yet, and its answer says so. Put your request into `contact-split-form.tsx`, and take `sentDetails` out there. Return `{ errors, message }` for what your server refuses:",
      code: 'const send: MessageFormSend = async (values, { signal }) => {\n  const answer = await fetch("/api/contact", {\n    method: "POST",\n    body: JSON.stringify(values),\n    signal,\n  });\n  if (!answer.ok) return { message: "That didn\'t work. Call us, or try again." };\n};',
    },
    {
      text: "Who you are stands in `place`, in `contact-split-data.tsx`. What it lacks leaves no gap: without an address there is none. Write the number with its calling code, so that it can be called from abroad.",
    },
    {
      text: "`reply` says when you answer. It is written once, and stands under the title, beside the button and in the answer.",
    },
    {
      text: "`look` puts the facts on a dark ground. `hours` takes an Opening Hours as well, which knows whether you are there now:",
      code: '<ContactSplit look="inverse" hours={<OpeningHours hours={hours} />} />',
    },
    {
      text: "The section runs on the server, and only the form in the browser. From a page on the server, pass `labels` that are texts, and change those that are functions in the data file.",
    },
  ],
  accessibility:
    "A section named by its title, with the facts before the form. The facts are a list of terms, and their links say what they do: “Call +1 (212) 555-0142”. The form is named “Write to us”, and each field has its label. What is wrong stands at its field, and the focus goes to the first one. Once the message has come, the focus goes to the title that says so. On a phone the number and the email are buttons in place of their lines, so nothing is read twice.",
} as const satisfies Item;
