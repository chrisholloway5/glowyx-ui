// Five columns, one with a long word, in a box that a test can make narrow, and a locked cell.
import { PreferenceMatrix } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Page() {
  return (
    <PreferenceMatrix
      label="Notifications"
      columns={["Email", "Push", "Desktop", "Text message", "Benachrichtigungseinstellungen"].map(
        (label) => ({ id: label, label }),
      )}
      pending={["comments:Benachrichtigungseinstellungen"]}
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
