import type { Sketch } from "@/lib/stair";

/*
 * The words around the two forms. Those inside them stand beside each form, in components/contact-booking/ and
 * components/job-page/. The office is in the browser with them, so nothing here may come from content/site.ts.
 */

const cm = (value: number) => `${Math.round(value * 10) / 10} cm`;

export const talk = {
  /** What a link has brought along, such as "Goes along: One bad step". */
  along: "This goes along with it:",
  leaveOut: "Leave it out",
  /** A stair from the drawing board, as it is read with the message. */
  stair: ({ steps, rise, going, height, room }: Sketch) =>
    `A stair ${cm(height)} high, with ${cm(room)} of room: ${steps} steps of ${cm(rise)}, ${cm(going)} deep`,
  noScript:
    "Your browser runs no scripts, so you can't choose a time here. Call or write, and we find one:",
  /** Said in place of the others for as long as no server is named in content/office.ts. */
  pretend: {
    notYet: "This is a sample. You can try all of it, and nobody hears of it.",
    booked: "This would be booked now",
    next: (email: string) =>
      `This is a sample: no email goes to ${email}, and nobody waits for you.`,
    /** In the calendar of whoever tries it. */
    event: (host: string) => `Sample, not booked: talk with ${host}`,
  },
};

export const application = {
  /** Beside the form. `readers` stand in the file of the job: "Ruairi and Hanneke". */
  promise: (readers: string) =>
    `${readers} read it. You hear from us within five working days, also if it is a no.`,
  privacy: (readers: string) =>
    `Only ${readers} see it. We delete it six months after the job is given away.`,
  pretend: {
    promise: "This is a sample. You can try all of it, and nobody gets to read it.",
    privacy: "Nothing leaves your browser.",
    sent: "This would have arrived now",
    answer: "Nobody writes to {email}, as there is no such office.",
  },
};
