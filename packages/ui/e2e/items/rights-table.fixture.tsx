import { type RightsGroup, type RightsRole, RightsTable } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const roles: RightsRole[] = Array.from({ length: 8 }, (_, at) => ({
  id: `r${at}`,
  label: `Role ${at + 1}`,
}));
const groups: RightsGroup[] = [
  {
    id: "plans",
    label: "Plans",
    rights: [
      { id: "see", label: "See plans" },
      { id: "delete", label: "Delete plans" },
    ],
  },
  {
    id: "rooms",
    label: "Rooms",
    rights: Array.from({ length: 24 }, (_, at) => ({
      id: `room${at}`,
      label: `Book room ${at + 1}`,
    })),
  },
];

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ maxWidth: 640 }}>
      <RightsTable roles={roles} groups={groups} />
    </div>,
  );
