import type { ReactNode } from "react";
import { addressOf } from "@/content/address";

/** The projects themselves are files in content/projects/. */
export const text = {
  title: "Stairs we have built",
  description: "Each page begins with what came of it, and ends with what we would do differently.",
};

/** Below the projects, or `null`. */
export const more: { label: string; href: string } | null = {
  label: "All our stairs",
  href: addressOf("/work"),
};

export const labels = {
  /** The name of the chips, for a screen reader. */
  kinds: "Kind of work",
  /** The chip that takes the choice back. */
  all: "All kinds",
  /** Said to a screen reader after a press on a chip. */
  found: (count: number, kind: string) => `${count} ${count === 1 ? "stair" : "stairs"}: ${kind}`,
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

/** The pages hand them over, as lib/projects.ts has read them. */
export const projects: readonly Project[] = [];
