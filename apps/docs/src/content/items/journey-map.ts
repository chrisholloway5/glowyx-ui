import type {
  JourneyMapLane,
  JourneyMapMood,
  JourneyMapMoodPoint,
  JourneyMapOwnProps,
  JourneyMapStage,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const { label, description, showLabel, emptyLabel, loading, loadingLabel } = chartBaseRows;

const mapProps = {
  stages: {
    type: "JourneyMapStage[]",
    description: "The columns, from the first contact on.",
  },
  lanes: {
    type: "JourneyMapLane[]",
    description:
      "The rows: what somebody does and thinks, what goes wrong, what could be better. One that says nothing at any stage is left out.",
  },
  mood: {
    type: "JourneyMapMood",
    description: "How it feels on the way, as a line.",
  },
  moodLabels: {
    type: "[string, string, string, string, string]",
    default: '["Very bad", "Bad", "Neutral", "Good", "Very good"]',
    description: "The words for the mood, from the worst to the best.",
  },
  layout: {
    type: '"auto" | "table" | "stages"',
    default: '"auto"',
    description:
      "A table; the stages below each other, each with its lanes; or these where the map is narrower than 40rem and the table elsewhere.",
  },
  headTitle: {
    type: "ReactNode",
    description:
      "Who it is about, in the corner of the table: a name, or a picture with one. Above the stages when they stand below each other.",
  },
  value: {
    type: "string | null",
    description:
      "The picked stage, by its id, when you hold it. With it, with defaultValue or with onValueChange, the names of the stages are buttons.",
  },
  defaultValue: { type: "string | null", description: "The stage that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the id that was picked, and with null when it is pressed again.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The text, the room around it, the height of the line, and the least width of a stage: 9, 11 or 13rem.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The headings of the stages when they stand below each other.",
  },
  label: { ...label, description: "Accessible name of the figure and of its table." },
  description,
  showLabel,
  emptyLabel,
  loading,
  loadingLabel,
} satisfies PropDocs<JourneyMapOwnProps>;

const stageRows = {
  id: { type: "string", description: "What the lanes and the mood call it by." },
  label: { type: "string", description: "What the stage is called." },
  detail: {
    type: "string",
    description: "A second, smaller line, such as how long the stage takes.",
  },
} satisfies PropDocs<JourneyMapStage>;

const laneRows = {
  id: { type: "string", description: "Tells the lanes apart." },
  label: { type: "string", description: "What the lane is about, such as Thinks." },
  cells: {
    type: "Record<string, string | string[]>",
    description:
      "By the stages' ids: a text, or several, which become a list. A stage without any stays empty.",
  },
  tone: {
    type: '"default" | "success" | "warning" | "error"',
    default: '"default"',
    description:
      "Marks the lane with a bar and a faint tint. Its label says the same: colour alone doesn't.",
  },
} satisfies PropDocs<JourneyMapLane>;

const moodRows = {
  points: {
    type: "JourneyMapMoodPoint[]",
    description: "One or several for each stage, in their order.",
  },
  label: { type: "string", default: '"Feels"', description: "The name of its lane." },
  after: {
    type: "string",
    default: "above all lanes",
    description: "The id of the lane that it stands below.",
  },
} satisfies PropDocs<JourneyMapMood>;

const pointRows = {
  stage: { type: "string", description: "The id of its stage." },
  value: {
    type: "number",
    description:
      "From -2, very bad, to 2, very good. Numbers between two words are drawn where they are, and named by the nearer one, halfway by the stronger.",
  },
  note: { type: "string", description: "Why, below the word." },
} satisfies PropDocs<JourneyMapMoodPoint>;

export default {
  kind: "chart",
  id: "journey-map",
  title: "Journey Map",
  description:
    "What someone does, thinks and feels on the way through your service, stage by stage.",
  category: "charts",
  keywords: ["customer journey", "experience map", "user research", "mood", "stages", "persona"],
  imports: ["JourneyMap"],
  usage:
    'export function Trip() {\n  return (\n    <JourneyMap\n      stages={[\n        { id: "find", label: "Find" },\n        { id: "book", label: "Book" },\n      ]}\n      lanes={[\n        { id: "does", label: "Does", cells: { find: "Reads reviews", book: "Fills in the form" } },\n      ]}\n      mood={{ points: [{ stage: "find", value: 1 }, { stage: "book", value: -1 }] }}\n      label="Booking a trip"\n    />\n  );\n}',
  examples: [
    "journey-map-basic",
    "journey-map-problems",
    "journey-map-phone",
    "journey-map-select",
  ],
  props: [
    { component: "JourneyMap", rows: mapProps, inherits: renderNote("figure") },
    { component: "JourneyMap stages", rows: stageRows },
    { component: "JourneyMap lanes", rows: laneRows },
    { component: "JourneyMap mood", rows: moodRows },
    { component: "JourneyMap mood points", rows: pointRows },
  ],
  variants: {
    axes: {
      layout: ["table", "stages"],
      mood: ["with", "without"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], layout: ["stages"] },
        why: "Without stages there is no layout.",
      },
      {
        when: { state: ["empty"], mood: ["without"] },
        why: "Without stages there is no mood to leave out.",
      },
    ],
  },
  notes: [
    {
      id: "mood",
      title: "The line of the mood",
      text: "Each point stands over its stage, however long the texts are, and several in one stage are spread over it. A stage without a point breaks the line, so that nobody reads a mood that you don't know. The word of each point stands below it, with your note.",
    },
    {
      id: "print",
      title: "On paper",
      text: 'A long map is printed four stages at a time, each part with the names of the lanes. Paper that is narrower than 40rem gets the stages below each other, as a phone does; `layout="table"` keeps the table.',
    },
    layoutNote(
      "A Journey Map is as high as its texts, which wrap and are never cut. All stages are equally wide, and when they don't fit the table scrolls sideways while the names of the lanes stay.",
      "In a right-to-left page the first stage stands on the right and the line runs to the left.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action:
        "Moves to the table when it is wider than its place, and to the next stage that can be picked.",
    },
    { keys: "Arrow Left or Arrow Right", action: "Scrolls the table while it has the focus." },
    { keys: "Enter or Space", action: "Picks the stage, or lets go of it." },
  ],
  accessibility:
    "It is a real table in a figure named by label: the stages are the headers of its columns, the lanes those of its rows, and several entries in a cell are a list. The line and the faces are hidden from screen readers, because the mood stands below them in words: Bad: the form was lost. In a narrow place each stage is a section with a heading. The names of stages that can be picked are native buttons that say whether they are pressed. A table that scrolls can be reached by Tab and has a name.",
  motion: "Nothing moves by itself.",
  size: {
    limit: 3_100,
    why: "It is a table, sections of their own where there is no room for one, and a line over both that knows which stages have no mood.",
  },
  variables: [
    {
      name: "--glowyx-journey-map-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a stage, where the stages stand one below the other.",
      part: ["journey-map-stage", "journey-map-heading"],
    },
    {
      name: "--glowyx-journey-map-gap",
      default: "0.75rem",
      description: "The space between two stages that stand one below the other.",
      part: "journey-map-stages",
    },
    {
      name: "--glowyx-journey-map-mood-height",
      default: "6rem",
      description: "How high the line of the mood is.",
      part: "journey-map-plot",
    },
  ],
} as const satisfies Item;
