import type { CommitGraphCommit, CommitGraphOwnProps, CommitGraphRef } from "glowyx-ui";
import type { Item } from "../item.ts";
import { chartBaseRows } from "../shared/chart-base.ts";
import { chartColoursNote, layoutNote } from "../shared/charts.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const { label, description, showLabel, emptyLabel, loading, loadingLabel } = chartBaseRows;

const graphProps = {
  commits: {
    type: "CommitGraphCommit[]",
    description:
      "The changes, the newest first, as git log gives them. One whose id comes twice, as when two pages overlap, is drawn once.",
  },
  columns: {
    type: '("refs" | "author" | "date" | "id")[]',
    default: "all four",
    description:
      "What stands beside the message, in this order. refs, the branches and tags, stand at the end of the message. A column that no change has is left out.",
  },
  maxLanes: {
    type: "number",
    default: "8",
    description: "How many lanes there are at most. All further ones share the last, dashed.",
  },
  line: {
    type: '"curve" | "elbow"',
    default: '"curve"',
    description: "How a line changes its lane.",
  },
  shortId: {
    type: "number",
    default: "7",
    description: "How many characters of an id are written.",
  },
  value: {
    type: "string | null",
    description:
      "The picked change, by its id, when you hold it, also one with a link, as when its page is open. With it, with defaultValue or with onValueChange, messages without a link are buttons.",
  },
  defaultValue: { type: "string | null", description: "The change that is picked to begin with." },
  onValueChange: {
    type: "(value) => void",
    description: "Called with the id that was picked, and with null when it is pressed again.",
  },
  hasMore: {
    type: "boolean",
    default: "false",
    description: "Whether there are older changes, for the button below the list.",
  },
  onLoadMore: {
    type: "({ signal }) => Promise<unknown>",
    description:
      "Adds older changes to commits. The button waits for the promise, and offers another try when it fails. signal is aborted when the graph goes away.",
  },
  moreLabels: {
    type: "Partial<LoadMoreLabels>",
    default: '{ load: "Show older" }',
    description: "The words of that button and around it. They are on the Load More page.",
  },
  maxHeight: {
    type: "number | string",
    description:
      "The most height the list takes, in px or as CSS. It then scrolls in a box, under its header. Without it the list is as high as its rows.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Rows of 28, 32 or 40px, with text and lanes to match.",
  },
  label: { ...label, description: "Accessible name of the figure and of its table." },
  description,
  showLabel,
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description:
      "The language in which the parents of a merge are listed. Until the page hydrates it is US English.",
  },
  text: {
    type: "Partial<CommitGraphText>",
    description:
      "The words the graph writes itself, for another language: the headers, and what it says for a merge, a first commit, a branch and a tag.",
  },
  emptyLabel,
  loading,
  loadingLabel,
} satisfies PropDocs<CommitGraphOwnProps>;

const commitRows = {
  id: { type: "string", description: "Its hash, whole." },
  parents: {
    type: "string[]",
    description:
      "The ids of the changes it was made on: two or more for a merge, none for the first one.",
  },
  message: { type: "string", description: "Its first line." },
  author: { type: "string", description: "Who made it." },
  date: {
    type: "string",
    description: "As it shall be read, such as 3 March: the graph writes no dates itself.",
  },
  refs: {
    type: "CommitGraphRef[]",
    description:
      "The branches and tags that stand at it. Two show in a row, and all when it is picked.",
  },
  href: { type: "string", description: "Makes the message a link, in place of a button." },
} satisfies PropDocs<CommitGraphCommit>;

const refRows = {
  name: { type: "string", description: "What the branch or the tag is called." },
  kind: {
    type: '"branch" | "tag" | "current"',
    default: '"branch"',
    description: "current is the branch one is on.",
  },
} satisfies PropDocs<CommitGraphRef>;

export default {
  kind: "chart",
  id: "commit-graph",
  title: "Commit Graph",
  description:
    "The history of a project as a list of changes, with its branches as lines beside it.",
  category: "charts",
  keywords: ["git", "history", "branches", "log", "version control", "merge", "commits"],
  imports: ["CommitGraph"],
  usage:
    'export function History() {\n  return (\n    <CommitGraph\n      commits={[\n        { id: "9c41f0b", parents: ["5d0a77e", "e2b86c4"], message: "Merge the search field" },\n        { id: "e2b86c4", parents: ["0b6e5c9"], message: "Search as people type" },\n        { id: "5d0a77e", parents: ["0b6e5c9"], message: "Show opening hours" },\n        { id: "0b6e5c9", parents: [], message: "Begin the website" },\n      ]}\n      label="History"\n    />\n  );\n}',
  examples: [
    "commit-graph-basic",
    "commit-graph-select",
    "commit-graph-many-branches",
    "commit-graph-long",
  ],
  props: [
    { component: "CommitGraph", rows: graphProps, inherits: renderNote("figure") },
    { component: "CommitGraph commits", rows: commitRows },
    { component: "CommitGraph refs", rows: refRows },
  ],
  variants: {
    axes: {
      line: ["curve", "elbow"],
      columns: ["message", "all"],
      size: ["sm", "md", "lg"],
      state: ["default", "selected", "empty"],
    },
    except: [
      {
        when: { state: ["empty"], line: ["elbow"] },
        why: "Without changes there is no line.",
      },
      {
        when: { state: ["empty"], columns: ["all"] },
        why: "Without changes there are no columns.",
      },
    ],
  },
  notes: [
    {
      id: "from-git",
      title: "From git",
      text: "`git log --all --date-order` gives the changes in the right order, and its placeholders `%H`, `%P`, `%s`, `%an`, `%ad` and `%D` are the id, the parents with spaces between them, the message, the author, the date and the refs. A parent that isn't in your list lets its line run out at the bottom. One that stands above its child, which a wrong order brings, gets no line.",
    },
    {
      id: "lanes",
      title: "Lanes in a list of your own",
      text: "`commitLanes(commits, { maxLanes })` gives each change its `lane` and its `links`: the pieces of line in its row, each with `from`, `to` and `part`, which is `through` for one that passes, `in` for one that comes from the top edge to the dot, and `out` for one that goes from the dot to the bottom edge. It works on a server too. The first parent keeps the lane, a merge opens one, and free lanes are used again from the start.",
    },
    {
      id: "long-histories",
      title: "Long histories",
      text: "Above 200 changes only the rows near the view are in the page, with `maxHeight` those near the box. The browser's own search then finds only what is drawn. Older changes that join at the end move no lane of those above.",
    },
    layoutNote(
      "A Commit Graph is as high as its rows. A message keeps to one line and is cut where there is no more room. The picked one is whole, and the browser shows any other when a mouse rests on it. On a touch screen only picking does, so let people pick where messages are long. A narrow graph leaves out the author under 42rem, the date under 36rem and the id under 28rem.",
      "In a right-to-left page the lines stand on the right, and further lanes to their left.",
    ),
    chartColoursNote,
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Moves to the next message that is a link or a button, and to Show older.",
    },
    { keys: "Enter", action: "Follows the link, or picks the change." },
    { keys: "Space", action: "Picks the change, or lets go of it." },
    { keys: "Arrow keys", action: "Scroll the list, when it has a maxHeight and the focus." },
  ],
  accessibility:
    "It is a real table in a figure named by label. The lines are hidden from screen readers, and what they mean is said in words after the message: Merge of 5d0a77e and e2b86c4, or First commit. Branches and tags have their kind before their name. Messages are native links or buttons. The picked button says that it is pressed, and the picked link that it is the current one. A long list says how many rows it has. Lanes differ by their place, and colour is an extra. A column that is left out for lack of room is left out for everybody.",
  motion: "Nothing moves by itself.",
  size: {
    limit: 3_400,
    why: "Lines, columns that give way, branches and tags, picking, and long lists that are drawn in part, grow, and hold their place at any text size are its own: the lanes are in a file apart, and it takes only the figure from the shared parts.",
  },
} as const satisfies Item;
