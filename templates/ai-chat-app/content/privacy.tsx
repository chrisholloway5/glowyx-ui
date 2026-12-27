import { Link } from "glowyx-ui";
import type { LegalPageProps } from "@/components/legal-page/legal-page";
import { limits } from "@/lib/limits";
import { pages, site } from "./site";

/**
 * A sample for an orchard that doesn't exist. It says what this template does as it is. Once a provider answers in
 * place of the stand-in, the part "What is sent" has to name it, and a lawyer has to read all of it.
 */
export const privacy = {
  title: "Privacy",
  description: "What stays in your browser, and what leaves it when you ask something.",
  locale: site.locale,
  notices: [
    {
      tone: "warning",
      text: "This is sample text for a made-up orchard. Have your own checked by a lawyer.",
    },
  ],
  facts: [
    { label: "Valid from", date: "2026-12-01" },
    { label: "For", value: "Everybody who asks something here" },
  ],
  summary: [
    { text: "Your conversations and files are in your browser alone.", part: "browser" },
    { text: "A question goes to our server to be answered, and isn't kept there.", part: "sent" },
    { text: "Nobody counts what you do here.", part: "counting" },
  ],
  parts: [
    {
      id: "browser",
      title: "What stays in your browser",
      note: "Clear the data of your browser, and all of it is gone.",
      clauses: [
        "Your conversations, the files that you add, and your settings are kept by the browser that you use. We can't see them.",
        <>
          You can save all of it as a file, and delete all of it, under{" "}
          <Link href={pages.settings.href}>{pages.settings.title}</Link>.
        </>,
      ],
    },
    {
      id: "sent",
      title: "What is sent when you ask",
      note: "Leave out what you wouldn't write on a postcard.",
      clauses: [
        {
          text: "When you ask something, our server gets",
          points: [
            `your question, and up to ${limits.messages - 1} messages before it,`,
            "the files that you have attached to them, and",
            "what you have written under “What it should know about you”.",
          ],
        },
        "It writes the answer, and keeps nothing of it once that is done.",
        site.isPretend
          ? "At the moment no assistant of anybody else takes part: a program of our own answers with texts that were written beforehand."
          : "The answer is written by the assistant of another company, which has to be named here with its address.",
      ],
    },
    {
      id: "counting",
      title: "Counting and cookies",
      clauses: [
        "There are no cookies, no ads and no counting of visits. Nothing on these pages is loaded from anybody else.",
      ],
    },
    {
      id: "ask",
      title: "Whom to ask",
      clauses: [
        <>
          Write to <Link href={`mailto:${site.email}`}>{site.email}</Link>, and somebody of the
          orchard answers.
        </>,
      ],
    },
  ],
  versions: [],
} satisfies LegalPageProps;
