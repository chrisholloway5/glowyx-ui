import { ExamNavigator } from "glowyx-ui";

export default function ExamNavigatorSections() {
  return (
    <ExamNavigator
      className="max-w-sm"
      size="sm"
      defaultValue="r2"
      items={[
        { id: "l1", section: "Listening", status: "answered" },
        { id: "l2", section: "Listening", status: "answered" },
        { id: "l3", section: "Listening", status: "answered", flagged: true },
        { id: "l4", section: "Listening", status: "answered" },
        { id: "r1", section: "Reading", status: "answered" },
        { id: "r2", section: "Reading" },
        { id: "r3", section: "Reading" },
        { id: "w1", section: "Writing", label: "Letter" },
        { id: "w2", section: "Writing", label: "Essay" },
      ]}
    />
  );
}
