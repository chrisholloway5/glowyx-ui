import {
  ToolPicker,
  ToolPickerContent,
  ToolPickerGroup,
  ToolPickerItem,
  type ToolPickerItemProps,
  ToolPickerTrigger,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const many = ["Notes", "Tables", "Mail", "Maps", "Photos", "Weather", "Music", "News", "Shops"];

function Page() {
  const [status, setStatus] = useState<ToolPickerItemProps["status"]>("connect");
  return (
    <main style={{ paddingTop: 320 }}>
      <ToolPicker max={3} defaultValue={["web"]}>
        <ToolPickerTrigger />
        <ToolPickerContent>
          <ToolPickerItem value="web" title="The web" />
          <ToolPickerItem
            value="calendar"
            title="Calendar"
            status={status}
            onConnect={async () => {
              setStatus("connecting");
              await new Promise((resolve) => setTimeout(resolve, 100));
              setStatus("ready");
            }}
          />
          <ToolPickerGroup title="More">
            {many.map((title) => (
              <ToolPickerItem key={title} value={title} title={title} />
            ))}
          </ToolPickerGroup>
        </ToolPickerContent>
      </ToolPicker>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
