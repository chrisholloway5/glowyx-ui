import type {
  ProgressMarkerOwnProps,
  ProgressSectionOwnProps,
  ProgressSectionsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const sectionsProps: PropDocs<ProgressSectionsOwnProps> = {
  label: {
    type: "string",
    required: true,
    description: "What the whole is, such as Storage. It names the bar for screen readers.",
  },
  max: { type: "number", default: "100", description: "What the full width stands for." },
  legend: {
    type: '"none" | "below" | "end"',
    default: '"none"',
    description:
      "Where the names and the figures stand: under the bar, after it, or nowhere. Without a legend the name of the bar holds them all.",
  },
  size: {
    type: '"xs" | "sm" | "md" | "lg"',
    default: '"md"',
    description: "How high the bar is: 4, 6, 8 or 16px, which grow with the page's text size.",
  },
  gap: { type: "boolean", default: "true", description: "Parts the sections by 2px." },
  format: {
    type: "Intl.NumberFormatOptions",
    description:
      "How the figures are written, such as gigabytes. Without it, each is its share of max, in percent.",
  },
  locale: {
    type: "string",
    default: "the reader's own",
    description: "The language of the figures.",
  },
};

const sectionProps: PropDocs<ProgressSectionOwnProps> = {
  value: {
    type: "number",
    required: true,
    description: "How much of the whole it is, in the unit of max. 0 takes no room.",
  },
  label: { type: "string", required: true, description: "What it is, such as Photos." },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error" | "chart-1" to "chart-5" | "empty"',
    default: "the chart colours in turn",
    description:
      "Its colour. empty is for what is left: it stands in the legend and leaves the track as it is.",
  },
  children: {
    type: "ReactNode",
    description:
      'Text inside the bar, in one of the size "lg". It shows only where it fits as a whole.',
  },
};

const markerProps: PropDocs<ProgressMarkerOwnProps> = {
  value: { type: "number", required: true, description: "Where it stands, in the unit of max." },
  label: {
    type: "string",
    required: true,
    description: "What it marks, such as Limit. It stands in the legend or in the bar's name.",
  },
};

export default {
  kind: "component",
  id: "progress-sections",
  title: "Progress Sections",
  description: "One whole in its parts: storage by kind, votes, or a sum with a goal.",
  category: "feedback",
  keywords: ["storage bar", "stacked progress", "quota", "votes", "budget", "goal", "segments"],
  imports: ["ProgressSection", "ProgressSections"],
  usage:
    '<ProgressSections label="Storage" legend="below">\n  <ProgressSection value={36} label="Photos" />\n  <ProgressSection value={16} label="Apps" />\n  <ProgressSection value={7} label="Mail" />\n</ProgressSections>',
  examples: [
    "progress-sections-basic",
    "progress-sections-inside",
    "progress-sections-votes",
    "progress-sections-goals",
  ],
  exampleTitles: {
    "progress-sections-basic": "Storage, with what is free",
    "progress-sections-inside": "Words in the bar",
    "progress-sections-votes": "Two answers",
    "progress-sections-goals": "Goals on the way",
  },
  notes: [
    {
      id: "one-whole",
      title: "One whole",
      text: "It shows how one thing is split up. To compare several, such as the storage of five people, take a Stacked Bar Chart. For how far a task has got take Progress, which also counts steps.",
    },
    {
      id: "sums",
      title: "Sums that don't fit",
      text: "Sections that add up to more than `max` are drawn smaller together, so that they fill the bar and nothing is cut off, and the console warns in development. The figures keep the true numbers. A section too small to be seen still gets 2px.",
    },
    {
      id: "components-among-them",
      title: "Your own components among them",
      text: "The children are drawn once for the bar and again for the legend. A component of yours may stand among them if it has its numbers from its props: one that loads them or keeps them in a state would do so in each place by itself.",
    },
  ],
  props: [
    { component: "ProgressSections", rows: sectionsProps, inherits: renderNote("div") },
    {
      component: "ProgressSection",
      rows: {
        ...sectionProps,
        className: { ...classNameRow, description: "Classes for its piece of the bar." },
      },
    },
    {
      component: "ProgressMarker",
      rows: {
        ...markerProps,
        className: { ...classNameRow, description: "Classes for its line." },
      },
    },
    { component: "ProgressLegend", rows: { render: renderRow, className: classNameRow } },
  ],
  variants: {
    axes: {
      size: ["xs", "sm", "md", "lg"],
      legend: ["none", "below", "end"],
      colors: ["turns", "tones"],
    },
    except: [
      {
        when: { colors: ["tones"], size: ["xs", "sm", "lg"] },
        why: "The colours are the same at every size.",
      },
    ],
  },
  panel: { stage: "wide" },
  accessibility:
    "Several values are no single progress, so the bar is an image with a name, and the legend a list with the figures. Without a legend the name of the bar holds every section with its figure. Colour is never the only sign: the legend stands in the order of the bar, and in forced colours each section has a hatching of its own, in the bar and in the legend.",
  motion:
    "The sections and markers move to new values over 150 ms, and are there at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-progress-sections-height",
      default: "var(--glowyx-progress-size, 0.5rem)",
      description: "How thick the bar is.",
      part: "progress-sections-track",
    },
  ],
} as const satisfies Item;
