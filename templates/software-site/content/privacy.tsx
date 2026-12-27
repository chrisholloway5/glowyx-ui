import { ClauseRef, Link } from "glowyx-ui";
import type { LegalPageProps } from "@/components/legal-page/legal-page";
import { company } from "@/components/legal-page/legal-page-data";
import { pages, site } from "./site";

const mail = <Link href={`mailto:${site.email}`}>{site.email}</Link>;

/**
 * The privacy notice: a sample as the terms are, and with the same notice above it. What it says of this website
 * is true of the site as it comes, and stops being true with the first thing you add, such as statistics, a map,
 * a film from elsewhere, a switch for day and night that remembers the choice, or a payment.
 */
export const privacy = {
  title: pages.privacy.title,
  description: "What we know about you and your helpers, what for, and how long.",
  facts: [
    { label: "Valid from", date: "2026-10-01" },
    { label: "For", value: "This website and your plans" },
    { label: "Questions", value: mail },
  ],
  summary: [
    { text: "This website sets no cookies and counts nobody.", part: "website" },
    { text: "What you write to us is only for the answer.", part: "writing" },
    { text: "Who sees a plan is up to those who plan.", part: "plans" },
    { text: `We delete your plans ${site.keptFor} after you leave.`, part: "how-long" },
    { text: "You can see, correct, take along and delete what is yours.", part: "rights" },
  ],
  parts: [
    {
      id: "who",
      title: "Who is responsible",
      clauses: [
        `Responsible for this website and for your account is ${company}.`,
        <>For all questions about what we know of you, write to {mail}.</>,
      ],
    },
    {
      id: "website",
      title: "When you visit this website",
      changed: "2026-10-01",
      note: "No cookies, no statistics, nothing from other companies.",
      clauses: [
        "This website sets no cookies and counts nobody. It keeps nothing in your browser, and loads its pictures and typefaces from our own server.",
        `Your browser itself looks through the page "${pages.news.title}" for the words that you search for there. They stand in the address of the page, so they go along when you load it again or send it to somebody.`,
        "Our server learns the address of your connection, the page that you ask for and the time, as every server does. It keeps them for seven days, to find faults and attacks.",
      ],
    },
    {
      id: "writing",
      title: "When you write to us",
      note: "Your address is only for the answer.",
      clauses: [
        {
          text: "The form on the contact page sends us",
          points: ["your name,", "your mail address, and", "your message and what it is about."],
        },
        "We need them to answer you, and use them for nothing else. We delete them six months after the last letter.",
      ],
    },
    {
      id: "news",
      title: "When you ask for our news",
      note: "One address, for one kind of mail.",
      clauses: [
        "We keep your mail address, and send you one mail with each release. We don't look whether you open it.",
        "Each mail has a link that ends it. After that we delete your address on the same day.",
        `The feed of the page "${pages.news.title}" needs no address. We don't know who reads it.`,
      ],
    },
    {
      id: "account",
      title: "When you start a plan",
      clauses: [
        "We keep your mail address, the plan that you have chosen, and whether you pay by the month or by the year.",
        "If you pay, we also keep your bills with the name and the address on them, for as long as tax law asks us to.",
      ],
    },
    {
      id: "plans",
      title: "What stands in your plans",
      note: "You decide what your helpers write, and who reads it.",
      clauses: [
        "A plan holds the names of helpers, their jobs and hours, notes, photos and costs. Those who plan decide what goes in, and who sees which part of it.",
        "We look into a plan only when somebody asks us for help with it. The plan's own log says when we did.",
        "If you are a helper and want something about you to be changed, ask those who plan first. They can do it at once.",
      ],
    },
    {
      id: "others",
      title: "Who works for us",
      note: "Three companies help us. None of them may use it for itself.",
      clauses: [
        {
          // Name yours here, each with its place.
          text: "What we know is also with companies that work for us:",
          points: [
            "one whose servers we rent,",
            "one that delivers our mail, and",
            "one that takes payments.",
          ],
        },
        "They may use it only for that work. We sell nothing of it, and give it to nobody else, unless a court makes us.",
      ],
    },
    {
      id: "how-long",
      title: "How long we keep it",
      clauses: [
        `We delete your plans ${site.keptFor} after you leave, or on the same day if you ask for that.`,
        <>
          The bills in <ClauseRef to="account">part</ClauseRef> stay for as long as tax law asks.
        </>,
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
        <>Write to {mail}. You have our answer within thirty days.</>,
        "If you think that we do something wrong, you can also turn to the authority for privacy where you live.",
      ],
    },
  ],
  versions: [
    {
      date: "2026-10-01",
      title: "Version 2",
      text: "Says how long our server keeps the address of your connection.",
    },
    { date: "2024-03-11", title: "Version 1", text: "The first notice." },
  ],
} satisfies LegalPageProps;
