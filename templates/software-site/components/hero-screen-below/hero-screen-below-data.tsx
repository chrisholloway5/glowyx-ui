import { SceneBoard } from "glowyx-ui";
import { BellRingIcon, ListChecksIcon, UsersRoundIcon } from "lucide-react";
import type { ReactNode } from "react";
import { eventsAYear, freeEvents } from "@/content/prices";
import { places, site } from "@/content/site";

export interface ScreenCaption {
  title: string;
  text: string;
  icon: ReactNode;
}

export const text = {
  eyebrow: "For clubs, libraries and museums",
  title: "Your whole event on one page",
  description: `${site.name} turns a date into jobs and gives each one a name. Nobody has to ask what is next.`,
  action: { label: "Start a plan", href: places.start },
  secondAction: { label: "See how it works", href: places.how },
  note: `Free for ${eventsAYear(freeEvents)}. No card.`,
  /** What is seen on the screen, in one sentence, for those who don't see it. */
  screenLabel: "A board with the jobs for an open house in four columns, from to do until done",
  /** What the window's bar shows. */
  address: `${new URL(site.url).host}/open-house`,
};

/**
 * Any element of 16:10 or wider, such as an `img` with its `width` and `height` and an empty `alt`. This one
 * shows a quarter of itself on a phone, where the whole would be too small to read.
 */
export const screen: ReactNode = (
  <SceneBoard ratio="wide" crop="start" label="" className="@2xl:[--glowyx-sample-scenes-crop:0]" />
);

/** Three things that can be seen on the screen, so that nothing is told by the picture alone. */
export const captions: readonly ScreenCaption[] = [
  {
    title: "A date becomes jobs",
    text: "Book the hall, ask for chairs, hang the lights.",
    icon: <ListChecksIcon />,
  },
  {
    title: "Every job has a name",
    text: "People see their own first, and then the rest.",
    icon: <UsersRoundIcon />,
  },
  {
    title: "Late changes get through",
    text: "Forty guests more? Those it concerns hear of it.",
    icon: <BellRingIcon />,
  },
];
