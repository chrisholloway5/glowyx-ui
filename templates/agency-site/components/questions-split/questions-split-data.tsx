import type { Question } from "glowyx-ui";
import type { ReactNode } from "react";
import { Picture } from "@/components/picture";
import { email, hours } from "@/content/office";

export interface Colleague {
  /** One sentence: who they are, and that they answer themselves. */
  title: string;
  text?: string;
  /** Fills a square: an `img` with an empty `alt`, as the name stands beside it. */
  picture?: ReactNode;
  /** When they are there. An `OpeningHours` does as well, and knows whether that is now. */
  hours?: ReactNode;
  action: { label: string; href: string };
}

export const text = {
  title: "Before you call",
  description: "What people ask us in the first half hour, answered as we do there.",
};

/** The person beside the questions, or `null`. A real one, with their own picture. */
export const colleague: Colleague | null = {
  title: "Ask Hanneke",
  text: "Hanneke answers the phone, knows every price, and will tell you if you don't need us.",
  picture: <Picture file="person-hanneke.webp" alt="" sizes="20rem" />,
  hours,
  action: { label: "Write to Hanneke", href: `mailto:${email}` },
};

/**
 * Five to twelve. An answer begins with the answer. It is a text, where an empty line begins a new
 * paragraph, or paragraphs, lists and links of yours. The `id` stands in the address of a question.
 */
export const questions: readonly Question[] = [
  {
    id: "price-of-a-step",
    question: "What does a step cost?",
    answer:
      "Between €1,260 and €4,571 on the stairs that we show here, and each page says which. The price goes by what holds the step, not by the step.\n\nMending one begins at €380.",
  },
  {
    id: "move-out",
    question: "Do we have to move out?",
    answer:
      "For two nights. The old stair comes out on a Tuesday morning, and the new one can be walked on from Wednesday evening. Some people take a tent into the garden.",
  },
  {
    id: "permit",
    question: "Does a new stair need a permit?",
    answer:
      "Inside a house, mostly not. In a house that is protected, in one that you rent, and outside, nearly always. We ask before you have to, and you get the answer in writing.",
  },
  {
    id: "old-wood",
    question: "Can you use the old wood again?",
    answer:
      "The steps, often: planed down and turned over they are as good as new. What holds them, hardly ever.",
  },
  {
    id: "too-steep",
    question: "How steep is too steep?",
    answer:
      "Above 19 centimetres a step, most people slow down on the way down and hold on. We build up to 20, and only where there is no other way.",
  },
  {
    id: "no-steps",
    question: "What if one of us can't use stairs?",
    answer:
      "Then we begin with that, and not with the stair. A lift for a house needs a square metre and a half on each floor, and we know who builds good ones. We draw both, so that you can compare.",
  },
  {
    id: "abroad",
    question: "Do you work in other countries?",
    answer:
      "We draw and reckon for anywhere. We build where our van gets to in two days, ferries included.",
  },
];
