import type { Person } from "glowyx-ui";
import type { ReactNode } from "react";

export interface Leader extends Pick<Person, "id" | "name" | "role" | "picture" | "focalPoint"> {
  /** One sentence, set as large as a title. About their work: "passionate" says nothing. */
  words?: string;
  /** They have said it themselves, word for word. It gets quotation marks then. */
  said?: boolean;
  /** A paragraph, or several. */
  about?: ReactNode;
  links?: readonly { label: string; href: string }[];
}

/** The people themselves are files in content/people/. Those that say `leads: yes` stand here. */
export const text = {
  title: "Three names on every drawing",
  description:
    "One of them measures, one draws, one reckons. Nobody saws before all three have signed.",
};

/** The page hands them over, as lib/people.ts has read them. */
export const people: readonly Leader[] = [];
