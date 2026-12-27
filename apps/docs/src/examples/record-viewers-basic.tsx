import { RecordViewers, type Viewer } from "glowyx-ui";

const viewers: Viewer[] = [
  { id: "ana", name: "Ana Silva", doing: "writing" },
  { id: "ben", name: "Ben Okafor", doing: "reading" },
  { id: "mia", name: "Mia Larsen", doing: "reading", idle: true },
];

export default function RecordViewersBasic() {
  return <RecordViewers viewers={viewers} />;
}
