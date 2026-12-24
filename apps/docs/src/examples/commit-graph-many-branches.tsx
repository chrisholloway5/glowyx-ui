import { CommitGraph, type CommitGraphCommit } from "glowyx-ui";

const topics = ["Dates", "Maps", "Photos", "Prices", "Search", "Hours"];

/** Six branches at the same time, more than there are lanes for. */
const commits: CommitGraphCommit[] = [
  ...topics.map((topic, i) => ({
    id: `a${i}00000`,
    parents: [`b${i}00000`],
    message: `${topic}: mend what the review found`,
    refs: [{ name: topic.toLowerCase() }],
  })),
  ...topics.map((topic, i) => ({
    id: `b${i}00000`,
    parents: ["c000000"],
    message: `${topic}: first draft`,
  })),
  {
    id: "c000000",
    parents: ["d000000"],
    message: "Agree on what comes next",
    refs: [{ name: "main", kind: "current" }],
  },
];

export default function CommitGraphManyBranches() {
  return (
    <CommitGraph
      commits={commits}
      maxLanes={4}
      line="elbow"
      size="sm"
      label="Branches under way"
      className="w-full max-w-xl"
    />
  );
}
