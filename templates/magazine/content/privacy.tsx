import { Link } from "glowyx-ui";
import type { LegalPageProps } from "@/components/legal-page/legal-page";
import { paper } from "./paper";
import { pages } from "./site";

const mail = <Link href={`mailto:${paper.email}`}>{paper.email}</Link>;

/**
 * The privacy notice: a sample for a paper that doesn't exist. What it says of this website is true of the site as
 * it comes, and stops being true with the first thing that you add. What it says of the letters is how it should be:
 * see that your server does it, or write here what it does.
 */
export const privacy = {
  title: pages.privacy.title,
  description: "What we know about you, what for, and when we forget it.",
  notices: [
    {
      tone: "warning",
      text: "This is sample text for a made-up magazine, and no legal advice. Put your own here, and have a lawyer read it.",
    },
  ],
  facts: [
    { label: "Valid from", date: "2026-06-01" },
    { label: "For", value: "This website and the letters by mail" },
    { label: "Questions", value: mail },
  ],
  summary: [
    { text: "This website sets no cookies and counts nobody.", part: "website" },
    { text: "The search of the archive runs in your browser.", part: "search" },
    {
      text: "We keep your address for the letters that you chose, and for nothing else.",
      part: "letters",
    },
    { text: "No letter tells us whether you have opened it.", part: "letters" },
    { text: "You can see, correct and delete what is yours.", part: "rights" },
  ],
  parts: [
    {
      id: "who",
      title: "Who is responsible",
      clauses: [
        `Responsible for this website is ${paper.publisher.name}, ${paper.publisher.lines.join(", ")}.`,
        <>For all questions about what we know of you, write to {mail}.</>,
      ],
    },
    {
      id: "website",
      title: "When you visit this website",
      note: "No cookies, no statistics, nothing from other companies.",
      clauses: [
        "This website sets no cookies, counts nobody, and loads its pictures and typefaces from our own server.",
        "Our server learns the address of your connection, the page that you ask for and the time, as every server does. It keeps them for seven days, to find faults and attacks.",
        "Whether its pages are light or dark follows your device. Nothing is stored for that.",
      ],
    },
    {
      id: "search",
      title: "When you search the archive",
      note: "The search runs on your device. The words also stand in the address.",
      clauses: [
        "Your browser loads the words of all pieces and looks through them itself. While you type, nothing of that is sent to us.",
        "The words also stand in the address of the page, so that you can come back to them or send them to somebody. Whoever opens that address asks our server for it, and so do you if you load the page anew. Then it is noted there like any other address, for seven days.",
      ],
    },
    {
      id: "letters",
      title: "When you order a letter",
      note: "One address, the letters that you chose, and nothing beside them.",
      clauses: [
        "We keep your address and the letters that you chose, because you have asked for them. We send nothing until you have pressed the link in our first mail, and forget your address after two days if you don’t.",
        "We write down when you pressed that link, so that we can show that it was you.",
        "Our letters hold no picture that tells us whether you have opened them, and their links lead straight to where they say.",
        "Each letter has a link that ends it. Your address is deleted on the same day.",
      ],
    },
    {
      id: "rights",
      title: "What you can ask of us",
      clauses: [
        "You can ask what we know of you, have it corrected or deleted, and take it with you.",
        "If you think that we do something wrong, tell us, or go to the office for data protection where you live.",
      ],
    },
  ],
  versions: [{ date: "2026-06-01", title: "Version 1", text: "The first one." }],
} satisfies LegalPageProps;
