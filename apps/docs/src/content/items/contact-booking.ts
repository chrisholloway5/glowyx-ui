import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "contact-booking",
  category: "website-templates",
  family: "contact-forms",
  title: "Contact: Book a Talk",
  description: "Books a first talk: a free time on the visitor's own clock, then a short form.",
  keywords: [
    "book a call",
    "schedule a meeting",
    "appointment",
    "booking form",
    "discovery call",
    "calendar",
    "contact",
  ],
  makeItYours: [
    {
      text: "Nothing is booked yet, and the answer says so. Two functions in `contact-booking-form.tsx` stand in for your app: `sampleTimes` makes up the free times, and `sampleBook` takes a booking and forgets it. Put your own requests in their place. Only an answer with neither `taken`, `errors` nor `message` counts as booked. An error, or half a minute without an answer, says that nobody knows, and the visitor may press again. The same time comes with the same `id` then, so let your app keep it and answer as it did the first time. That holds after a reload too: the browser keeps the `id` and the time until the tab is closed, under a name that begins with `keepAs`, and nothing of who comes. In another tab it is a new one: look there whether the same address has a talk already.",
      code: 'const book = async (booking: Booking, { signal }: { signal: AbortSignal }) => {\n  const answer = await fetch("/api/talks", {\n    method: "POST",\n    body: JSON.stringify(booking),\n    signal,\n  });\n  if (answer.status === 409) return { taken: true };\n  if (!answer.ok) throw new Error("Not booked");\n  return { href: (await answer.json()).href };\n};',
    },
    {
      text: "Your app has the last word on every time, since two people can look at the same one. After `taken`, the visitor keeps what they wrote and sees up to four free times close to it. With an `href` they get a link to move or cancel the talk.",
    },
    {
      text: "Your clock and its place stand in `home`, and how long a talk takes in `duration`, both in `contact-booking-data.tsx`. Visitors see their own time everywhere, and yours beside it where the two differ. `ways` are the ways to talk, and the one with `asksPhone` asks for a number.",
    },
    {
      text: "Does your server know the free times already? Pass them as `times`, and nobody waits for them. With `now` from a page that is made for each visit, the days stand in its HTML too.",
      code: "<ContactBooking times={await freeTimes()} now={Date.now()} />",
    },
    {
      text: "The section runs on the server, and only the times and the form in the browser. In a client component, `form` takes the same form with functions of its own:",
      code: '<ContactBooking form={<ContactBookingForm host="Maud Everlant" getTimes={freeTimes} book={book} />} />',
    },
  ],
  accessibility:
    "A section named by its title. The days are a grid for the arrow keys, each with the number of its free times, and the times are radio buttons: to mark one opens nothing, “Next” does. Then the focus goes to the heading with the chosen time, and on the way back to that time. An answer that it was taken gets the focus, and the free times close to it are buttons below. Your answer in the end takes the focus with its title. The name of the time zone stands beside the times, in the form and in the answer.",
} as const satisfies Item;
