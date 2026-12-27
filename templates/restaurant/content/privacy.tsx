import { ClauseRef, Link } from "glowyx-ui";
import type { LegalPageProps } from "@/components/legal-page/legal-page";
import { house } from "@/components/legal-page/legal-page-data";
import { pages, site } from "./site";

const mail = <Link href={`mailto:${site.email}`}>{site.email}</Link>;

/**
 * The privacy notice: a sample as the terms are, and with the same notice above it. What it says of this website
 * is true of the site as it comes. It stops being true with the first thing you add, and the part about bookings
 * and orders as soon as your server takes them.
 */
export const privacy = {
  title: pages.privacy.title,
  description: "What we know about you, what for, and when we forget it.",
  facts: [
    { label: "Valid from", date: "2026-10-01" },
    { label: "For", value: "This website and your bookings" },
    { label: "Questions", value: mail },
  ],
  summary: [
    { text: "This website sets no cookies and counts nobody.", part: "website" },
    { text: "What you put in the basket stays in your browser.", part: "browser" },
    { text: "What you can't eat stays there too, and we never see it.", part: "browser" },
    { text: "You can see, correct and delete what is yours.", part: "rights" },
  ],
  parts: [
    {
      id: "who",
      title: "Who is responsible",
      clauses: [
        `Responsible for this website is ${site.name}, ${house}.`,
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
        "The link to a map leads to OpenStreetMap. It learns that you come from here once you press it, and not before.",
      ],
    },
    {
      id: "browser",
      title: "What stays in your browser",
      note: "It lies on your device, and you can delete it there.",
      clauses: [
        {
          text: "Your browser remembers for this website alone",
          points: [
            "whether the lamp is lit,",
            "what you have left out on the card, which tells about your health and is never sent to us,",
            "what is in your basket, and",
            "your bookings and orders.",
          ],
        },
        "All of it goes away when you delete the data of this website in your browser.",
      ],
    },
    {
      id: "bookings",
      title: "When you book or order",
      clauses: [
        // This holds for the sample. Say here what your server is sent and keeps.
        "This website is a sample. A booking and an order, with the name and the address in them, stay in your browser. Nobody receives them.",
      ],
    },
    {
      id: "letters",
      title: "When you write or call",
      clauses: [
        "We use your address and your number to answer you, and for nothing else. We delete letters six months after the last one.",
      ],
    },
    {
      id: "rights",
      title: "What you can ask of us",
      note: "One letter is enough, and it costs nothing.",
      clauses: [
        {
          text: "You can ask us",
          points: [
            "what we know about you,",
            "to correct what is wrong,",
            "to give you a file with it,",
            "to delete it, or",
            "to stop using it.",
          ],
        },
        <>
          Write to the address in <ClauseRef to="who">part</ClauseRef>. You have our answer within
          thirty days.
        </>,
        "If you think that we do something wrong, you can also turn to the authority for privacy where you live.",
      ],
    },
  ],
  versions: [{ date: "2026-10-01", title: "Version 1", text: "The first notice." }],
} satisfies LegalPageProps;
