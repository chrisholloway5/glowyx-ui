// Five columns in a box that a test can make narrow, with a locked cell.
import { PreferenceMatrix } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Page() {
  return (
    <PreferenceMatrix
      label="Notifications"
      columns={["Email", "Push", "Desktop", "Text message", "Newsletter"].map((label) => ({
        id: label,
        label,
      }))}
      rows={[
        { id: "comments", label: "Comments on my tasks" },
        { id: "sign-ins", label: "New sign-ins" },
      ]}
      locks={{ "sign-ins:Email": "Always on." }}
      defaultValue={{ "sign-ins": { Email: true } }}
      toggleColumn
      toggleRow
    />
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
