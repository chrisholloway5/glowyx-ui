import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "table-booking",
  category: "shop-templates",
  family: "booking",
  title: "Table Booking",
  description: "A table for some people, on a day, at a time: booked in three presses.",
  trades: ["food", "local-services"],
  keywords: [
    "restaurant reservation",
    "reserve a table",
    "book a table",
    "waiting list",
    "party size",
    "large group request",
    "opening times",
  ],
  usage: `import { TableBooking } from "@/components/table-booking/table-booking";

export default function Page() {
  return <TableBooking />;
}`,
  makeItYours: [
    {
      text: "Texts, hours and the telephone stand in `table-booking-data.tsx`. Closed days and holidays go into `hours`, where a holiday has a label that guests read. The sample stands still at a Friday noon: put `at = null` there, and it goes by the clock.",
      code: "export const at: string | null = null;",
    },
    {
      text: "Hand over the free tables as `times`, or a function as `findTimes` in a client component of yours, which is asked for each day and number of people. A time says the most people it is for, where the table stands, and with `full` that it is gone. Times of other days in the answer are offered when the day is full.",
      code: "<TableBooking findTimes={({ people, day }, signal) => askTheBook(people, day, signal)} />",
    },
    {
      text: '`onBook` sends the request. Until you answer `{ state: "confirmed" }` the guest reads that the table is asked for, and not yet confirmed. `{ state: "gone" }` is for a table that somebody else has by now, and a sentence says why it doesn\'t work. Check on your server that the table is still free. With `before` it is the change of a booking: keep that table until you confirm the new one, as the page tells the guest.',
      code: "<TableBooking onBook={async (wish, before) => await reserve(wish, before)} onCancel={giveBack} />",
    },
    {
      text: "Each request has an `id`. When no answer came and somebody sends the same table again, it is the same: answer as you did the first time. It is the same after a reload too: the browser keeps it until the tab is closed, under a name that begins with `keepAs`, with the day, the time and the number of people, and nothing of who asks. In another tab it is a new one, so the `id` alone doesn't keep anybody from two tables, or two deposits. Look also whether the same telephone number has asked for that day already.",
      code: 'const known = await db.booking.findFirst({\n  where: { OR: [{ id: wish.id }, { phone: wish.phone, day: wish.day, state: { not: "cancelled" } }] },\n});\nif (known?.id === wish.id) return { state: known.state, code: known.code };\nif (known && known.code !== before?.code) return "You have a table on that day already. Ring us for another one.";',
    },
    {
      text: "The link in your message leads to a page that hands over `booking`: there it can be changed and cancelled, up to `changeHours` before it. After that the page names the telephone.",
    },
    {
      text: "More people than `most` can't choose a table. They ask for one, up to a year ahead, and you ring them. Set `largest` to the same number, and the telephone is all they have.",
      code: "<TableBooking most={6} largest={6} />",
    },
    {
      text: "A deposit is told with its sum and its terms before anything is sent. It is paid on your payment page: answer with its address as `payHref`. `null` asks for none.",
    },
  ],
  keyboard: [
    { keys: "Arrow keys", action: "Go through the people, the days and the times." },
    { keys: "Tab", action: "Goes on to the next question, and from a time to the details." },
    { keys: "Escape", action: "Closes the details on a phone, and keeps what was typed." },
  ],
  accessibility:
    "People and times are two groups of radio buttons, and the days a grid with one stop. When another number of people or another day is chosen, the focus stays and the number of free times is read out. A day that is closed or full says so in its name, and why. What is said beside a time belongs to its name. After the request the focus goes to the title that says what is certain by now. Without scripts the telephone, the hours and the address can be read.",
} as const satisfies Item;
