import { StagePath } from "glowyx-ui";

const stages = [
  { id: "lead", label: "Lead" },
  { id: "offer", label: "Offer" },
  { id: "contract", label: "Contract" },
];
const ends = [
  { id: "won", label: "Won", kind: "won" },
  { id: "lost", label: "Lost", kind: "lost" },
] as const;

export default function StagePathWonLost() {
  return (
    <StagePath
      stages={stages}
      defaultValue="offer"
      ends={ends}
      reasons={["Price too high", "Went to somebody else", "No answer"]}
      locale="en-US"
    />
  );
}
