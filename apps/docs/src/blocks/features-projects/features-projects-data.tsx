import { SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";

/** The studio and its work are made up. */
export const text = {
  title: "Selected work",
  description:
    "Gardens and the furniture that stands in them, and now and then a room that somebody let us into.",
};

/** Below the projects, or `null`. */
export const more: { label: string; href: string } | null = {
  label: "All 46 projects",
  href: "#projects",
};

export const labels = {
  /** The name of the chips, for a screen reader. */
  kinds: "Kind of work",
  /** The chip that takes the choice back. */
  all: "Everything",
  /** Said to a screen reader after a press on a chip. */
  found: (count: number, kind: string) =>
    `${count} ${count === 1 ? "project" : "projects"}: ${kind}`,
};

export interface Project {
  name: string;
  /** One line on what was done. */
  what?: string;
  /** The chips are made from these, in the order in which they come. */
  kind: string;
  year: number;
  /** Shown by `look="list"`. */
  place?: string;
  /** Leave it out for a project without a page of its own. */
  href?: string;
  /** An `img` with its `alt`, or the image of your framework. It fills its box. */
  picture: ReactNode;
  /** The picture's width divided by its height. Default `4 / 3`. */
  ratio?: number;
}

/** Four to twelve, the best first. */
export const projects: readonly Project[] = [
  {
    name: "The long meadow",
    what: "Two hectares of grass, mown twice a year and walked all summer.",
    kind: "Gardens",
    year: 2026,
    place: "Galway",
    href: "#long-meadow",
    picture: <SamplePicture scene="hills" label="A low house among hills in the evening sun" />,
  },
  {
    name: "A room for one chair",
    what: "One chair, one lamp, and the wall that stood in the way taken out.",
    kind: "Rooms",
    year: 2026,
    place: "Ghent",
    href: "#one-chair",
    picture: <SamplePicture scene="room" label="An armchair by a floor lamp and a tall plant" />,
    ratio: 3 / 4,
  },
  {
    name: "Benches for a quay",
    what: "Eleven benches of oak, each with its back to the wind and its face to the boats.",
    kind: "Public places",
    year: 2025,
    place: "Bergen",
    href: "#quay-benches",
    picture: <SamplePicture scene="harbour" label="Three houses on a quay with sailing boats" />,
    ratio: 1,
  },
  {
    name: "Table for ten",
    what: "It comes apart without a tool, since it had to go up a spiral stair.",
    kind: "Furniture",
    year: 2025,
    place: "Porto",
    href: "#table-for-ten",
    picture: (
      <SamplePicture scene="table" label="A wooden table by a window, with fruit and a jug" />
    ),
  },
  {
    name: "Three parking spaces",
    what: "Now a lime tree with a seat around it, and a lamp that people wait under.",
    kind: "Gardens",
    year: 2025,
    place: "Ghent",
    href: "#parking-spaces",
    picture: <SamplePicture scene="street" label="A tree and a street lamp before town houses" />,
    ratio: 3 / 4,
  },
  {
    name: "Two walls fewer",
    what: "The kitchen now has the morning sun, and the bath a window at last.",
    kind: "Rooms",
    year: 2024,
    place: "Turku",
    href: "#two-walls",
    picture: <SamplePicture scene="plan" label="The plan of a flat with a table in its middle" />,
  },
  {
    name: "Stands for a potter",
    what: "Blocks of ash that hold one vase each, for a show that moves every month.",
    kind: "Furniture",
    year: 2024,
    place: "Porto",
    picture: <SamplePicture scene="object" label="A vase with a dry branch on two blocks" />,
    ratio: 1,
  },
  {
    name: "A wall for every tool",
    what: "Each one has its outline behind it, so everybody sees what is missing.",
    kind: "Rooms",
    year: 2023,
    place: "Bergen",
    href: "#tool-wall",
    picture: <SamplePicture scene="workshop" label="A workbench under a wall of tools" />,
  },
];
