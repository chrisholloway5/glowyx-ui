import { SampleLogo, SamplePicture } from "glowyx-ui";
import type { ReactNode } from "react";

export interface StageLink {
  label: string;
  href: string;
  /** A few words at the end of its line: how many, what it costs, who. */
  note?: string;
  /**
   * An `img` with an empty `alt`, or the image of your framework. It shows on a wide page while its link has
   * the pointer or the focus, and is loaded when the menu opens.
   */
  picture?: ReactNode;
}

/** Sillmoor, the studio on all pages of this kind, and its address are made up. */
export const labels = {
  /** The word that opens the menu, and its name while it is open. */
  menu: "Menu",
  close: "Close",
  /** The names of the two lists of links, for a screen reader. */
  main: "Main",
  elsewhere: "Elsewhere",
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
};

/** An `img` with the company's name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Sillmoor" mark={14} size="sm" />;

/** Up to six. Whoever has more pages shows them in a bar: here nobody sees them before they press. */
export const links: readonly StageLink[] = [
  {
    label: "Work",
    href: "#work",
    note: "46 places, and what became of them",
    picture: <SamplePicture scene="hills" label="" />,
  },
  {
    label: "Services",
    href: "#services",
    note: "What each one costs",
    picture: <SamplePicture scene="plan" label="" />,
  },
  {
    label: "People",
    href: "#people",
    note: "Eleven, at one table",
    picture: <SamplePicture scene="table" label="" />,
  },
  {
    label: "Jobs",
    href: "#jobs",
    note: "Two free places",
    picture: <SamplePicture scene="workshop" label="" />,
  },
  {
    label: "Contact",
    href: "#contact",
    note: "Half an hour with Maud",
    picture: <SamplePicture scene="harbour" label="" />,
  },
];

/** What people look for at the foot of the menu. Each may be left out. */
export const foot: {
  address?: readonly string[];
  links?: readonly { label: string; href: string; external?: boolean }[];
} | null = {
  address: ["Kattendijk 14", "9000 Ghent"],
  links: [
    { label: "hello@sillmoor.example", href: "mailto:hello@sillmoor.example" },
    { label: "Pictures from the sites", href: "https://pictures.example", external: true },
    { label: "A letter, four times a year", href: "#letter" },
  ],
};
