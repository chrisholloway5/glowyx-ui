import { StagePath } from "glowyx-ui";

const stages = [
  { id: "new", label: "New" },
  { id: "talks", label: "Talks" },
  { id: "offer", label: "Offer" },
  { id: "signing", label: "Signing" },
];

export default function StagePathBasic() {
  return <StagePath stages={stages} defaultValue="talks" locale="en-US" />;
}
