import { JourneyMap } from "glowyx-ui";

export default function JourneyMapPhone() {
  return (
    <JourneyMap
      layout="stages"
      stages={[
        { id: "find", label: "Finds the shop", detail: "Monday" },
        { id: "order", label: "Orders", detail: "Wednesday" },
        { id: "unpack", label: "Unpacks", detail: "Saturday" },
      ]}
      lanes={[
        {
          id: "does",
          label: "Does",
          cells: {
            find: "Sees a lamp at a friend's and asks for the name",
            order: ["Measures the table", "Chooses the small one"],
            unpack: "Looks for the bulb in the box",
          },
        },
        {
          id: "ideas",
          label: "Ideas",
          tone: "success",
          cells: { unpack: "Say on the order page that a bulb isn't included" },
        },
      ]}
      mood={{
        points: [
          { stage: "find", value: 1 },
          { stage: "order", value: 2 },
          { stage: "unpack", value: -1, note: "It stays dark until Monday" },
        ],
      }}
      label="Buying a lamp"
      className="w-full max-w-sm"
    />
  );
}
