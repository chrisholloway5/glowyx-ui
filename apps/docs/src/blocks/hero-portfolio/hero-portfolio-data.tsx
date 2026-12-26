import { SamplePicture, SamplePortrait } from "glowyx-ui";
import type { ReactNode } from "react";

/** Noor, the town and the work are made up. */
export const text = {
  name: "Noor Haddad",
  title: "I draw letters for shops that mean to stay.",
  description:
    "Fascias, windows and the numbers beside the door: drawn by hand, painted by hand, and put up by the person who drew them.",
};

/** A small round picture beside the name, or `null`. The name says who it is, so it needs no `alt` text. */
export const portrait: ReactNode = <SamplePortrait seed={4} crop="head" />;

/** Whether you take work now, in words, or `null`. `isFree` only colours the dot. */
export const availability: { text: string; isFree: boolean } | null = {
  text: "Free for new work from March",
  isFree: true,
};

/** Where you are, with the time there, or `null`. The zone is one of the IANA names. */
export const place: { name: string; timeZone: string } | null = {
  name: "Pellingrove",
  timeZone: "Europe/Lisbon",
};

export const action: { label: string; href: string } | null = {
  label: "See the work",
  href: "#work",
};

/** Beside the button, with one to copy it: many people have no program that a link to an address opens. */
export const email: string | null = "noor@haddad-lettering.example";

export const labels = {
  /** The name of the row of pictures, for a screen reader. */
  work: "New work",
  copy: "Copy the address",
  copied: "Copied",
  notCopied: "Not copied",
};

/** The language of the time. */
export const locale = "en-US";

export interface HeroPiece {
  title: string;
  /** Beside the title, such as the year or the kind of work. */
  detail?: string;
  href: string;
  /** An `img` with its `alt`, or the image of your framework. It fills its box. */
  picture: ReactNode;
  /** Its width divided by its height. All pieces have about the same area, so a wide one is lower. */
  ratio: number;
}
/** Two to eight, the newest first. */
export const pieces: readonly HeroPiece[] = [
  {
    title: "Marrow & Daughter",
    detail: "2026",
    href: "#marrow",
    picture: (
      <SamplePicture scene="street" label="A row of town houses with a shop at the corner" />
    ),
    ratio: 4 / 5,
  },
  {
    title: "The Rope Works",
    detail: "2026",
    href: "#rope-works",
    picture: <SamplePicture scene="workshop" label="A workbench under a wall of tools" />,
    ratio: 3 / 2,
  },
  {
    title: "Little Harbour Stage",
    detail: "2025",
    href: "#stage",
    picture: <SamplePicture scene="stage" label="A stage with a microphone in a beam of light" />,
    ratio: 1,
  },
  {
    title: "Quay No. 9",
    detail: "2025",
    href: "#quay",
    picture: <SamplePicture scene="harbour" label="Sailing boats before three houses on a quay" />,
    ratio: 16 / 10,
  },
  {
    title: "Osterfen Pottery",
    detail: "2024",
    href: "#pottery",
    picture: <SamplePicture scene="object" label="A vase with a dry branch" seed={2} />,
    ratio: 3 / 4,
  },
];
