import { cn } from "cn";
import {
  type Person,
  PersonCard,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { people as ourPeople, text } from "./team-grid-data";

export interface TeamGridProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  people?: readonly Person[];
  /** Name and role below a portrait, in the middle below a round one, or on the picture's foot. */
  look?: "plain" | "round" | "over";
  /** Shows all pictures in grey, for photos that don't go together. Colour comes back under the pointer. */
  grey?: boolean;
}

/** Three in a row where four would leave one alone. */
const inThrees = (count: number) =>
  count < 4 || (count % 4 === 1 && count % 3 !== 1) || count === 6;

/** Everybody with a portrait, a name and what they do. */
export function TeamGrid({
  title = text.title,
  description = text.description,
  people = ourPeople,
  look = "plain",
  grey = false,
  ...props
}: TeamGridProps) {
  return (
    <Section {...props}>
      <SectionHeader
        align={look === "round" ? "center" : "start"}
        layout={look === "round" ? "stack" : "split"}
      >
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      {/* Two in a row on a phone: with one, twelve people are twelve screens. */}
      <ul
        // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for none
        role="list"
        className={cn(
          "grid grid-cols-[repeat(auto-fill,minmax(min(100%,max(8rem,(100%-1rem)/2)),1fr))] gap-x-4 gap-y-8 @2xl:grid-cols-3 @2xl:gap-x-6 @5xl:gap-x-8",
          !inThrees(people.length) && "@5xl:grid-cols-4",
          look === "over" ? "@2xl:gap-y-6 @5xl:gap-y-8" : "@2xl:gap-y-12",
        )}
      >
        {people.map((person) => (
          <PersonCard
            key={person.id}
            render={<li />}
            person={person}
            layout={look === "over" ? "over" : "top"}
            shape={look === "round" ? "circle" : "rounded"}
            show={["role"]}
            // From 13 on the headings would fill a list of the page's headings with names.
            headingLevel={people.length > 12 ? null : undefined}
            className={cn(
              // At 320 px a long surname is wider than its column, and is broken as its language has it.
              "hyphens-auto",
              grey && greys,
            )}
          />
        ))}
      </ul>
    </Section>
  );
}

/** A touch screen has no pointer that could bring the colour back, so it keeps it. */
const greys =
  "[@media(hover:hover)]:[&_[data-slot=person-media]]:grayscale [@media(hover:hover)]:[&:is(:hover,:focus-within)_[data-slot=person-media]]:grayscale-0";
