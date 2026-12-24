import { PreferenceMatrix } from "glowyx-ui";

export default function PreferenceMatrixBasic() {
  return (
    <PreferenceMatrix
      label="Reminders"
      className="max-w-xl"
      columns={[
        { id: "email", label: "Email" },
        { id: "push", label: "Push" },
      ]}
      rows={[
        { id: "comments", label: "Comments on my tasks" },
        { id: "due", label: "Due dates" },
        { id: "summary", label: "Weekly summary" },
      ]}
      defaultValue={{ comments: { email: true, push: true }, due: { push: true } }}
    />
  );
}
