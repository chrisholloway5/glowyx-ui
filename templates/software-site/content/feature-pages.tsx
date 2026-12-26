import {
  SceneBoard,
  SceneCalendar,
  SceneChart,
  SceneChat,
  SceneChecklist,
  SceneInbox,
  SceneTable,
} from "glowyx-ui";
import {
  BellIcon,
  BoxesIcon,
  CalendarPlusIcon,
  CameraIcon,
  ClockIcon,
  Columns3Icon,
  FunnelIcon,
  HistoryIcon,
  KeyRoundIcon,
  PrinterIcon,
  RefreshCwIcon,
  SendIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { GridFeature } from "@/components/features-grid/features-grid-data";
import type { FeaturePoint } from "@/components/features-split/features-split-data";
import type { Feature } from "./features";
import { featurePages, pages } from "./site";

export interface FeaturePart {
  eyebrow: string;
  title: string;
  description: string;
  points: readonly FeaturePoint[];
  /** A screen of your product: an `img` with its `width` and `height`, or any element. */
  picture: ReactNode;
  /** To another page, where that one says more. */
  link?: { label: string; href: string };
}

export interface FeaturePage {
  /** One below the other, with the picture on the other side each time. */
  parts: readonly FeaturePart[];
  small: { title: string; description: string; features: readonly GridFeature[] };
}

/** On a phone a drawn screen shows the part of itself that says most. */
const drawn = {
  crop: "start",
  label: "",
  className: "@2xl:[--glowyx-sample-scenes-crop:0]",
} as const;

/** What stands on the page of each feature. Its title and its first sentence are in features.ts. */
export const featureContent: Record<Feature["id"], FeaturePage> = {
  board: {
    parts: [
      {
        eyebrow: "What is open",
        title: "What nobody has taken can't hide",
        description:
          "A new job begins in the first column, without a name. There it stays until somebody takes it.",
        points: [
          { start: "One press takes a job,", text: "and everybody sees whose it is now." },
          { start: "A job that waits", text: "says for whom, and since which day." },
          { start: "Done is done twice:", text: "a second person looks before it is closed." },
        ],
        picture: <SceneBoard {...drawn} highlight={0} />,
      },
      {
        eyebrow: "Handing over",
        title: "A job changes hands with all that belongs to it",
        description:
          "Notes, photos and costs stay with the job. Whoever takes it over begins where you stopped.",
        points: [
          { start: "Talk stands beside the job,", text: "and not in five different mailboxes." },
          { start: "Only those it concerns", text: "are told that something is new." },
        ],
        picture: <SceneInbox {...drawn} />,
        link: { label: "See how the day itself goes", href: featurePages.checklists.href },
      },
    ],
    small: {
      title: "Made to be kept tidy",
      description: "A board is only of use while people believe what it says.",
      features: [
        {
          icon: <Columns3Icon />,
          title: "Columns of your own",
          description: "Call them what your house calls them, and have as many as you need.",
        },
        {
          icon: <FunnelIcon />,
          title: "My jobs only",
          description: "One press leaves what is yours. The next one brings the rest back.",
        },
        {
          icon: <CameraIcon />,
          title: "A photo says it",
          description: "Take a picture of the broken lamp, and it hangs on the job at once.",
        },
      ],
    },
  },
  calendar: {
    parts: [
      {
        eyebrow: "The week",
        title: "It counts back from the open door",
        description:
          "You say when the doors open. What has to happen first is spread over the days before.",
        points: [
          { start: "Move the evening,", text: "and every job before it moves along." },
          { start: "A shift that is too long", text: "is marked before anybody has worked it." },
          { start: "Days off stay free,", text: "because people write them in themselves." },
        ],
        picture: <SceneCalendar {...drawn} />,
      },
      {
        eyebrow: "Rooms and things",
        title: "Two people can't have the same ladder",
        description:
          "Rooms, ladders and the good projector have a calendar too. Whoever comes second is told so at once.",
        points: [
          { start: "You see who has it,", text: "until when, and whether they would share." },
          { start: "What is out for repair", text: "can't be booked until it is back." },
        ],
        picture: <SceneTable {...drawn} />,
        link: { label: "See all houses in one table", href: featurePages.places.href },
      },
    ],
    small: {
      title: "It fits the calendar that people have",
      description: "Nobody has to look in a new place to know when to be there.",
      features: [
        {
          icon: <CalendarPlusIcon />,
          title: "In your own calendar",
          description: "Every shift can be read in the calendar on your phone, and stays right.",
        },
        {
          icon: <RefreshCwIcon />,
          title: "Swaps without calls",
          description: "Offer a shift, and those who can take it are asked. The first yes has it.",
        },
        {
          icon: <BellIcon />,
          title: "A word the day before",
          description: "Everybody hears where to be and when, once, and not at midnight.",
        },
      ],
    },
  },
  checklists: {
    parts: [
      {
        eyebrow: "On the day",
        title: "The next job is the one that is lit",
        description:
          "Nobody reads a plan with a crate in their arms. So the list shows one thing large, and the rest below.",
        points: [
          { start: "A tick is seen by all,", text: "at the door, in the hall and in the office." },
          { start: "What is late", text: "goes to somebody who has time, if you say so." },
          { start: "It works in the cellar:", text: "without a connection it catches up later." },
        ],
        picture: <SceneChecklist {...drawn} />,
      },
      {
        eyebrow: "When it changes",
        title: "Forty guests more, and nobody runs",
        description:
          "Change the number once. The chairs, the glasses and the people at the door hear of it.",
        points: [
          { start: "The list writes itself anew,", text: "and says what is different." },
          {
            start: "One line to everybody",
            text: "stands above the list until they have read it.",
          },
        ],
        picture: <SceneChat {...drawn} />,
        link: { label: "See how a job gets a name", href: featurePages.board.href },
      },
    ],
    small: {
      title: "Good on paper too",
      description: "Some like a sheet in their pocket. They get the same list.",
      features: [
        {
          icon: <PrinterIcon />,
          title: "Large on one sheet",
          description: "One press prints the day so that it can be read from two steps away.",
        },
        {
          icon: <ClockIcon />,
          title: "Ticks have a time",
          description: "Afterwards you see what took long, and plan it longer next year.",
        },
        {
          icon: <HistoryIcon />,
          title: "Last year's list",
          description: "Begin with what worked, and change only what is different this time.",
        },
      ],
    },
  },
  places: {
    parts: [
      {
        eyebrow: "All houses",
        title: "One line for each door that opens",
        description:
          "What is ready, what waits and for whom: read it from top to bottom before the first coffee.",
        points: [
          { start: "Sort by what is late,", text: "and the house that needs you stands on top." },
          { start: "Open a line", text: "and you are on that evening's board." },
          { start: "Every house keeps its ways:", text: "columns and names are its own." },
        ],
        picture: <SceneTable {...drawn} highlight={2} />,
      },
      {
        eyebrow: "Afterwards",
        title: "See which evening filled the house",
        description:
          "Guests, hours and costs stand side by side, so next year's sum begins with real numbers.",
        points: [
          { start: "Counted at the door,", text: "by two phones or by ten." },
          { start: "One page for those who pay,", text: "without the names of your helpers." },
        ],
        picture: <SceneChart {...drawn} />,
        link: { label: "See which plan holds how many houses", href: pages.pricing.href },
      },
    ],
    small: {
      title: "Many houses, one order",
      description: "What they share is shared, and the rest stays in the house.",
      features: [
        {
          icon: <BoxesIcon />,
          title: "One stock for all",
          description: "See where the good chairs are, and which house has them next.",
        },
        {
          icon: <KeyRoundIcon />,
          title: "Rights by house",
          description: "Whoever plans in one house reads the others, and changes nothing there.",
        },
        {
          icon: <SendIcon />,
          title: "A report on Mondays",
          description: "The week in five lines, by mail, to those who want it.",
        },
      ],
    },
  },
};
