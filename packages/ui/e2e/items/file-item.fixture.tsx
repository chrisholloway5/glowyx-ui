import { FileItem, type FileItemProps } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const states: FileItemProps["state"][] = ["ready", "uploading", "done", "error", "missing"];
const long = "Minutes of the general meeting of the housing association in spring.pdf";

export function Files() {
  const [names, setNames] = useState(["one.pdf", "two.pdf", "three.pdf"]);
  const [opened, setOpened] = useState("");
  return (
    <div style={{ width: 320 }}>
      {(["row", "tile", "chip"] as const).map((layout) => (
        <div key={layout} data-testid={layout}>
          {states.map((state) => (
            <div key={state}>
              <FileItem
                name="Lease.pdf"
                bytes={248_000}
                locale="en-US"
                error="Too large"
                progress={40}
                {...{ layout, state }}
              />
            </div>
          ))}
        </div>
      ))}
      <FileItem data-testid="long" name={long} bytes={248_000} onRemove={() => {}} />
      <ul style={{ padding: 0 }}>
        {names.map((name) => (
          <FileItem
            key={name}
            name={name}
            render={<li />}
            nameRender={<button type="button" onClick={() => setOpened(name)} />}
            onRemove={() => setNames((all) => all.filter((one) => one !== name))}
          />
        ))}
      </ul>
      <output>{opened}</output>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Files />);
