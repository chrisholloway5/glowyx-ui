import { CommitGraph, type CommitGraphCommit } from "glowyx-ui";

const commits: CommitGraphCommit[] = [
  {
    id: "9c41f0be27",
    parents: ["5d0a77e913", "e2b86c4f05"],
    message: "Merge the search field",
    author: "Ines",
    date: "12 March",
    refs: [{ name: "main", kind: "current" }],
  },
  {
    id: "7710ad3c8e",
    parents: ["5d0a77e913"],
    message: "Try a map of all branches",
    author: "Tobias",
    date: "11 March",
    refs: [{ name: "branch-map" }],
  },
  {
    id: "e2b86c4f05",
    parents: ["1f93d2a6b4"],
    message: "Search while people type, and wait until they pause",
    author: "Maren",
    date: "11 March",
  },
  {
    id: "5d0a77e913",
    parents: ["0b6e5c91fa"],
    message: "Show opening hours on a phone",
    author: "Ines",
    date: "10 March",
    refs: [{ name: "v1.4", kind: "tag" }],
  },
  {
    id: "1f93d2a6b4",
    parents: ["0b6e5c91fa"],
    message: "Add an index of all titles",
    author: "Maren",
    date: "9 March",
  },
  {
    id: "0b6e5c91fa",
    parents: ["c3d8841e70"],
    message: "Sort the shelves by subject",
    author: "Tobias",
    date: "6 March",
  },
  {
    id: "c3d8841e70",
    parents: [],
    message: "Begin the library's website",
    author: "Ines",
    date: "2 March",
  },
];

export default function CommitGraphBasic() {
  return (
    <CommitGraph
      commits={commits}
      label="History of the library's website"
      className="w-full max-w-3xl"
    />
  );
}
