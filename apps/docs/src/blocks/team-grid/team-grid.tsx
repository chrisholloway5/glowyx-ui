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

/** Three or four stand side by side from a tablet on: whichever leaves nobody alone in the last row. */
function columnsOf(count: number) {
  const leavesOne = (columns: number) => count > columns && count % columns === 1;
  const isThree = count < 4 || count === 6 || (leavesOne(4) && !leavesOne(3));
  return cn(
    leavesOne(3) && !leavesOne(4) ? "@2xl:[--team-columns:4]" : "@2xl:[--team-columns:3]",
    isThree ? "@5xl:[--team-columns:3]" : "@5xl:[--team-columns:4]",
  );
}

/** Two in a row on a phone, or one where two have less than 8rem each. With one, twelve people are twelve screens. */
const width =
  "w-[min(100%,max((100%-1rem)/2,(8rem-(100%-1rem)/2)*999))] @2xl:w-[calc((100%-(var(--team-columns)-1)*var(--team-gap))/var(--team-columns))]";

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
      {/* No grid: a short last row stands in the middle where the title does. */}
      <ul
        // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for none
        role="list"
        className={cn(
          "flex flex-wrap gap-x-4 gap-y-8 @2xl:gap-x-(--team-gap) @2xl:[--team-gap:1.5rem] @5xl:[--team-gap:2rem]",
          columnsOf(people.length),
          look === "round" && "justify-center",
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
              width,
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
