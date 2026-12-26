import type { Question } from "glowyx-ui";
import { eventsAYear, freeEvents, prices } from "@/content/prices";
import { pages, site } from "@/content/site";

export interface HelpLine {
  text: string;
  /** The words of the link after it. */
  label: string;
  href: string;
}

export const text = {
  title: "What people ask before they start",
  description: "The short answer comes first, and the reasons after it.",
};

/** The last line, for those whose question isn't here. */
export const help: HelpLine = {
  text: "Something else?",
  label: "Write to us",
  href: pages.contact.href,
};

/**
 * Six to ten, those that keep people from buying first. An answer begins with the answer: "Yes, for as long as
 * you like". It is a text, where an empty line begins a new paragraph, or paragraphs, lists and links of yours.
 * The `id` stands in the address of a question, so keep it when the words change.
 */
export const questions: readonly Question[] = [
  {
    id: "try",
    question: "Can we try it without paying?",
    answer: `Yes, for as long as you like. ${prices.room.name} is free, holds ${eventsAYear(freeEvents)} and asks for no card. When you need more, you choose a larger plan, and everything you have planned moves along.`,
  },
  {
    id: "helpers",
    question: "Does every helper need an account?",
    answer:
      "No. You send them a link, and behind it they see their own jobs, tick them off and say when they can't come. Only those who plan need an account.",
  },
  {
    id: "last-year",
    question: "Can we bring last year's list?",
    answer: (
      <>
        <p>Yes, as it is. These three go in without any work before:</p>
        <ul>
          <li>a spreadsheet with one job in each line,</li>
          <li>a calendar file with shifts and dates,</li>
          <li>plain text that you paste.</li>
        </ul>
        <p>
          If it is something else, <a href={`mailto:${site.email}`}>send us what you have</a>, and
          we tell you what it takes.
        </p>
      </>
    ),
  },
  {
    id: "change",
    question: "Can we change to another plan later?",
    answer: `Yes, at the end of any month, up or down. If you go back to ${prices.room.name}, all your events stay there to read, and you can go on changing ${freeEvents} of them.`,
  },
  {
    id: "leave",
    question: "How do we leave?",
    answer:
      "With one button in the settings, at the end of any month. You get a file with all your plans, people and costs, which opens in any spreadsheet.\n\nThirty days later we delete our copy. If you need it gone sooner, say so, and it is gone the same day.",
  },
  {
    id: "who-sees",
    question: "Who can see our plans?",
    answer:
      "Only the people you invite, and each of them only what you open to them. We look into a plan when you ask us for help with it, and the plan's own log says when we did.",
  },
  {
    id: "no-connection",
    question: "Does it work without a connection?",
    answer:
      "Yes, if your plan has it: the table above says which do. Few cellars have a signal, so the list of the day is kept on your phone. What you tick off down there goes out as soon as you are back upstairs.",
  },
  {
    id: "on-the-evening",
    question: "Who helps us on the evening itself?",
    answer:
      "Somebody picks up the phone until your last guest has gone, if your plan has that: the table above says which do. And for everybody there is a page to print, with the ten things that go wrong most often and what to do about each.",
  },
];
