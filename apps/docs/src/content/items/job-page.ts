import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "job-page",
  title: "Job Page",
  description: "One job: what one does, what it pays, how it goes on, and a short application.",
  category: "website-templates",
  family: "hiring",
  trades: ["agency"],
  keywords: [
    "job posting",
    "vacancy",
    "careers page",
    "application form",
    "job description",
    "apply for a job",
    "job ad",
  ],
  makeItYours: [
    {
      text: "The whole job stands in `job-page-data.tsx`. Make one such file for each job and give its parts to the section as props. Delete `sample: true`, and search engines get the facts, until the last day.",
      code: '<JobPage {...gardener} url="https://sillmoor.example/jobs/gardener" />',
    },
    {
      text: "`pay` is what people look for first. Leave it out, and the console says so while you develop.",
      code: 'pay: { min: 2900, max: 3300, currency: "EUR", per: "month" }',
    },
    {
      text: "After `closes` the form is gone at midnight in your `timeZone`, the text stays, and `similar` shows what is free. `now` lets a server send it closed at once:",
      code: "<JobPage now={new Date()} />",
    },
    {
      text: "The form sends nothing yet. Put your request into `send`, in `job-page-form.tsx`: `formData` has the fields and the files, which leave the device only then. Return `errors` or `message` for what you refuse. What you throw counts as no answer: the form says so, and sends the same `id` once more. Keep one application for each `id`.",
      code: 'const send: MessageFormSend = async (_, { formData, signal }) => {\n  const answer = await fetch("/api/apply", { method: "POST", body: formData, signal });\n  if (!answer.ok) throw new Error("Not sent");\n};',
    },
    {
      text: "`questions` are two about the work. The data file says which ones to leave out, and why.",
    },
  ],
  accessibility:
    "Pay, place, hours and the last day are a description list right after the `h1`, and each part of the text has a heading one level below. Every field has a visible label, faults are listed above the form with links to their fields, and what was written stays, files too. The button at the foot of a phone comes after the text in the order of Tab, and only while it is shown. Without scripts an address stands in place of the form.",
  motion: "The button at the foot of a phone is there or not. Nothing slides.",
} as const satisfies Item;
