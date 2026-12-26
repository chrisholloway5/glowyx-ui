import { Link } from "glowyx-ui";
import type { LegalPageProps } from "@/components/legal-page/legal-page";
import { pages, site } from "./site";

const mail = <Link href={`mailto:${site.email}`}>{site.email}</Link>;

/**
 * The privacy notice: a sample that shows how one can be built. What it says of this website is true of the
 * site as it comes, and stops being true with the first thing you add, such as statistics, a film from
 * elsewhere, or a server for the form. It is no legal advice.
 */
export const privacy = {
  title: pages.privacy.title,
  description: "What I know about you when you visit or write, what for, and for how long.",
  /** Once the text is your own, and a lawyer has read it, make this an empty list. */
  notices: [
    {
      tone: "warning",
      text: `This is sample text, and ${site.name} is made up. It is no legal advice. Have your own checked by a lawyer.`,
    },
  ],
  facts: [
    { label: "Valid from", date: "2026-11-01" },
    { label: "For", value: "This website and letters to me" },
    { label: "Questions", value: mail },
  ],
  summary: [
    { text: "This website sets no cookies and counts nobody.", part: "website" },
    { text: "What you write is only for my answer.", part: "letters" },
    { text: "I throw letters away after a year, unless we work together.", part: "how-long" },
    { text: "You can ask what I have about you, and have it deleted.", part: "rights" },
  ],
  parts: [
    {
      id: "who",
      title: "Who is responsible",
      clauses: [
        `${site.name}, ${site.place}, is responsible for this website and for what you write to me.`,
        <>For all questions about it, write to {mail}.</>,
      ],
    },
    {
      id: "website",
      title: "When you look around",
      note: "No cookies, no statistics, nothing from other companies.",
      clauses: [
        "This website sets no cookies and counts nobody. Its pictures and typefaces come from the same server as its pages.",
        "That server learns the address of your connection, the page that you ask for and the time, as every server does. It keeps them for seven days, to find faults and attacks.",
        "Your browser remembers whether you chose day or night. It also keeps a letter that you haven’t sent yet, until you close the tab. Neither leaves your device.",
      ],
    },
    {
      id: "letters",
      title: "When you write to me",
      note: "Name, address, letter and files, and only to answer you.",
      clauses: [
        {
          text: "The form sends me",
          points: [
            "your name and your email address,",
            "what it is, your budget and the day, if you say them, and",
            "your letter and the files that you add.",
          ],
        },
        "I need them to answer you and to say what the work would cost. I use them for nothing else, and pass them on to nobody.",
      ],
    },
    {
      id: "how-long",
      title: "How long I keep it",
      clauses: [
        "If nothing comes of it, I delete your letter and its files after a year.",
        "If we work together, I keep our letters and the bills for as long as tax law asks me to.",
      ],
    },
    {
      id: "rights",
      title: "What you can ask of me",
      note: "One line is enough, and it costs nothing.",
      clauses: [
        {
          text: "You can ask me",
          points: [
            "what I have about you,",
            "to correct what is wrong,",
            "to give you a copy, or",
            "to delete it.",
          ],
        },
        <>Write to {mail}. You have my answer within thirty days.</>,
        "If you think that I do something wrong, you can also turn to the authority for privacy where you live.",
      ],
    },
  ],
  versions: [{ date: "2026-11-01", title: "Version 1", text: "The first notice." }],
} satisfies LegalPageProps;
