import { availableSpans, type MessageFormSend, type WeeklyHours } from "glowyx-ui";
import type {
  Booking,
  BookingAnswer,
  ContactBookingFormProps,
} from "@/components/contact-booking/contact-booking-form";
import { email, phone, server, timeZone } from "@/content/office";
import { refusalOf, replyOf, timesIn } from "./answers";

/*
 * All that this site asks a server. Name yours in content/office.ts, and it is asked in this way:
 *
 *   GET  <server>/times?start=<moment>&end=<moment>
 *        200 and the free times between the two, each its beginning: ["2027-01-12T14:00:00Z", …]
 *
 *   POST <server>/bookings, with a Booking as JSON
 *        2xx  it is booked. {"href": "…"} may name the page where one can move or cancel it
 *        409  somebody else was faster
 *        422  something is wrong: {"errors": {"email": "…"}, "message": "…"}, with a sentence for whoever reads it.
 *             Without one the page says that it was refused, and how else to reach you
 *
 *   POST <server>/applications, a form with the fields, the files, and `job`, which is the name of the job's file
 *        2xx  it has arrived
 *        410  the job is gone
 *        413  the files are too large
 *        422  as above
 *
 * A server at another address than the site has to allow it ("access-control-allow-origin"), also when the browser asks
 * first with OPTIONS.
 *
 * Any other answer, and none, counts as "nobody knows": the page then offers to send it again, with the same `id`. So
 * answer an id that you know as you did the first time. That goes for a redirect too: a page that asks somebody to sign
 * in would come with a 200, and nothing would be booked. Check everything on your server once more: the times, the last
 * day of a job, how large a file is and what it really is. Whoever sends something need not have used this page.
 */

/** True for as long as no server is named. Both forms say so then. */
export const isPretend = server === null;

const messages = {
  refused: `Our server says no, and doesn't say why. Call ${phone}, or write to ${email}.`,
  gone: "This job was given away a moment ago. Write to us all the same: there will be another one.",
  tooLarge: "Your files are too large for our server. Send a link to them instead.",
};

async function ask(path: string, init: RequestInit): Promise<Response> {
  const answer = await fetch(`${server}${path}`, init);
  if (answer.ok || [409, 410, 413, 422].includes(answer.status)) return answer;
  throw new Error(`The server answers ${answer.status}`);
}

/** The free times of a few weeks. */
export const freeTimes: NonNullable<ContactBookingFormProps["getTimes"]> = async (
  { start, end },
  { signal },
) => {
  if (isPretend) return standIn.times(start, end);
  const answer = await ask(`/times?${new URLSearchParams({ start, end })}`, { signal });
  return timesIn(await answer.json());
};

/** Takes a time for somebody. */
export async function book(
  booking: Booking,
  { signal }: { signal: AbortSignal },
): Promise<BookingAnswer> {
  if (isPretend) return standIn.book(booking);
  const answer = await ask("/bookings", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(booking),
    redirect: "error",
    signal,
  });
  if (answer.status === 409) return { taken: true };
  const reply = await replyOf(answer);
  return answer.ok ? { href: reply.href } : refusalOf(reply, messages.refused);
}

/** Hands in an application with its files. */
export const sendApplication: MessageFormSend = async (values, { signal, formData }) => {
  if (isPretend) return standIn.apply(`${values.email}`);
  const init: RequestInit = { method: "POST", body: formData, redirect: "error", signal };
  const answer = await ask("/applications", init);
  if (answer.status === 410) return { ok: false, message: messages.gone };
  if (answer.status === 413) return { ok: false, message: messages.tooLarge };
  if (answer.ok) return { ok: true };
  return { ok: false, ...refusalOf(await replyOf(answer), messages.refused) };
};

/*
 * From here on: what stands in for a server, in the browser of whoever visits. Take it out once yours is there. Six
 * addresses show what else can happen:
 *
 *   slow@example.com      answers after ten seconds
 *   offline@example.com   the line breaks, and nobody knows whether it has arrived
 *   never@example.com     never answers
 *   refused@example.com   is refused, with a reason beside the field
 *   taken@example.com     somebody else took the time a moment ago
 *   gone@example.com      the job was given away a moment ago
 */

const TAKEN = "agency-taken-times";

/** The half hours in which the invented office talks. */
const hours: WeeklyHours = {
  timeZone,
  week: {
    1: [{ start: "14:00", end: "17:00" }],
    2: [{ start: "09:00", end: "12:30" }],
    3: [
      { start: "09:00", end: "12:30" },
      { start: "13:30", end: "17:00" },
    ],
    4: [{ start: "13:30", end: "17:00" }],
  },
};

/** The times that this browser has booked, each with its id. Where it keeps nothing, they are forgotten with the page. */
let memory: Record<string, string> = {};
function takenTimes(): Record<string, string> {
  try {
    const found: unknown = JSON.parse(localStorage.getItem(TAKEN) ?? "{}");
    if (found && typeof found === "object") memory = { ...memory, ...found };
  } catch {}
  return memory;
}

async function delay(email: string): Promise<void> {
  if (email === "never@example.com") return new Promise(() => {});
  await new Promise((done) => setTimeout(done, email === "slow@example.com" ? 10_000 : 700));
  if (email === "offline@example.com") throw new Error("The line broke.");
}

const refusal = {
  errors: { email: "Our post doesn't reach this address. Do you have another one?" },
};

const standIn = {
  async times(start: string, end: string): Promise<string[]> {
    await delay("");
    const taken = Object.keys(takenTimes());
    return (
      availableSpans(hours, { start, end }, { duration: 30, now: Date.now(), notice: 24 * 60 })
        .map((span) => span.start)
        // Some are given away already, the same ones each time.
        .filter((time) => ((Date.parse(time) / 1_800_000) * 37) % 11 < 6)
        .filter((time) => !taken.includes(new Date(time).toISOString()))
    );
  },
  async book({ id, start, email }: Booking): Promise<BookingAnswer> {
    await delay(email);
    if (email === "refused@example.com") return refusal;
    const time = new Date(start).toISOString();
    const taken = takenTimes();
    if (email === "taken@example.com" || (taken[time] && taken[time] !== id))
      return { taken: true };
    memory = { ...taken, [time]: id };
    try {
      localStorage.setItem(TAKEN, JSON.stringify(memory));
    } catch {}
    return {};
  },
  async apply(email: string): Promise<Awaited<ReturnType<typeof sendApplication>>> {
    await delay(email);
    if (email === "refused@example.com") return { ok: false, ...refusal };
    if (email === "gone@example.com") return { ok: false, message: messages.gone };
    return { ok: true };
  },
};
