import { ChangeSummary } from "glowyx-ui";

export default function ChangeSummaryInThePage() {
  return (
    <ChangeSummary
      changes={[
        {
          name: "street",
          label: "Street",
          section: "Address",
          before: "Elm Road 4",
          after: "Oak Road 9",
        },
        { name: "city", label: "City", section: "Address", before: "Leeds", after: "York" },
        {
          name: "note",
          label: "Note",
          section: "Other",
          before: "",
          after: "Deliveries go to the side door. Ring twice, and wait a moment: the bell is slow.",
        },
      ]}
    />
  );
}
