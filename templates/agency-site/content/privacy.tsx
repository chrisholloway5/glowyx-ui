import { Link } from "glowyx-ui";
import type { LegalPageProps } from "@/components/legal-page/legal-page";
import { address, email, name } from "./office";
import { pages } from "./site";

const mail = <Link href={`mailto:${email}`}>{email}</Link>;

/**
 * The privacy notice: a sample that shows how one can be built. What it says of this website is true of the site as it
 * comes, once a server of yours takes the bookings and applications. It stops being true with the first thing that you
 * add, such as statistics or a film from elsewhere. It is no legal advice.
 */
export const privacy = {
  title: pages.privacy.title,
  description:
    "What we know about you when you look around, book a talk or apply, what for, and for how long.",
  /** Once the text is your own, and a lawyer has read it, make this an empty list. */
  notices: [
    {
      tone: "warning",
      text: `This is sample text, and ${name} is made up. It is no legal advice. What stands in square brackets is missing. Have your own checked by a lawyer.`,
    },
  ],
  facts: [
    { label: "Valid from", date: "2026-12-01" },
    { label: "For", value: "This website, talks and applications" },
    { label: "Questions", value: mail },
  ],
  summary: [
    { text: "This website sets no cookies and counts nobody.", part: "website" },
    { text: "For a talk we need your name and your email address.", part: "talks" },
    {
      text: "Only those named on the page of a job read an application.",
      part: "applications",
    },
    { text: "We delete applications six months after the job is given away.", part: "how-long" },
    { text: "You can ask what we have about you, and have it deleted.", part: "rights" },
  ],
  parts: [
    {
      id: "who",
      title: "Who is responsible",
      clauses: [
        `${name}, ${address.street}, ${address.city}, ${address.country}, is responsible for this website and for all that you send us through it.`,
        <>For all questions about it, write to {mail}.</>,
      ],
    },
    {
      id: "website",
      title: "When you look around",
      note: "No cookies, no statistics, nothing from other companies.",
      clauses: [
        "This website sets no cookies and counts nobody. Its pictures and typefaces come from the same server as its pages.",
        "That server learns the address of your connection, the page that you ask for and the time, as every server does. It keeps them for [so many days], to find faults and attacks.",
        "Your browser remembers what you began to write in an application, for two weeks, and the day on which you sent one, for half a year. It keeps neither your name nor your address, link or files. All of that stays on your device.",
      ],
    },
    {
      id: "talks",
      title: "When you book a talk",
      clauses: [
        {
          text: "The form sends us",
          points: [
            "the time, and the time zone that you are in,",
            "your name, your email address, and your phone number if we should call,",
            "what it is about, if you say it, and the service or the stair that you were looking at.",
          ],
        },
        "We need them to talk to you and to prepare for it. We use them for nothing else, and pass them on to nobody.",
        "[Whose calendar and whose video calls you use, and in which country they are.]",
      ],
    },
    {
      id: "applications",
      title: "When you apply",
      note: "Read by the people named beside the form, and by nobody else.",
      clauses: [
        "The form sends us your name, your email address, your answers, and the link and the files that you add.",
        "We don't ask for your age, a picture, your family or what you earned before. If you send it all the same, we don't use it.",
        "We decide by reading. No program sorts you out.",
      ],
    },
    {
      id: "how-long",
      title: "How long we keep it",
      clauses: [
        "What you wrote for a talk: a year, unless we work together.",
        "An application: six months after the job is given away, in case somebody asks why. Longer only if you say that you would like it.",
        "If we work together, letters, drawings and bills for as long as the law asks us to.",
      ],
    },
    {
      id: "rights",
      title: "What you can ask of us",
      note: "One line is enough, and it costs nothing.",
      clauses: [
        {
          text: "You can ask us",
          points: [
            "what we have about you,",
            "to correct what is wrong,",
            "to give you a copy, or",
            "to delete it.",
          ],
        },
        <>Write to {mail}. You have our answer within thirty days.</>,
        "If you think that we do something wrong, you can also turn to the authority for privacy where you live.",
      ],
    },
  ],
  versions: [{ date: "2026-12-01", title: "Version 1", text: "The first notice." }],
} satisfies LegalPageProps;
