import { ScrollBox } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const command =
  "npx shadcn@latest add https://example.com/registry/data-table-with-a-long-name.json";
const line = { whiteSpace: "nowrap" } as const;

function Growing() {
  const [long, setLong] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setLong(!long)}>
        Change
      </button>
      <ScrollBox label="Command" data-testid="growing" style={{ width: 200 }}>
        <span style={line}>{long ? command : "npm i"}</span>
      </ScrollBox>
      <button
        type="button"
        onKeyDown={(event) => event.key === "x" && setLong(false)}
        onClick={() => setTimeout(() => setLong(false), 300)}
      >
        Shorten soon
      </button>
    </>
  );
}

const files = ["one.ts", "two.ts"];

function Files() {
  const [file, setFile] = useState("one.ts");
  const [hidden, setHidden] = useState(false);
  return (
    <div>
      {files.map((name) => (
        <button key={name} type="button" onClick={() => setFile(name)}>
          {name}
        </button>
      ))}
      <button type="button" onClick={() => setHidden(!hidden)}>
        Fold
      </button>
      <ScrollBox
        axis="both"
        hidden={hidden}
        label={file}
        restoreKey={file}
        data-testid="files"
        style={{ width: 200, height: 100 }}
      >
        <pre key={file} style={{ margin: 0, height: file === "one.ts" ? 900 : 500, width: 700 }}>
          {file}
        </pre>
      </ScrollBox>
    </div>
  );
}

function Reveal({ dir }: { dir: "ltr" | "rtl" }) {
  return (
    <div dir={dir}>
      <ScrollBox
        label={`Years ${dir}`}
        reveal="[aria-current]"
        data-testid={`reveal-${dir}`}
        style={{ width: 200 }}
      >
        <div style={{ display: "flex", width: 2000 }}>
          {Array.from({ length: 20 }, (_, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
              key={index}
              aria-current={index === 12 ? "date" : undefined}
              style={{ width: 100, flex: "none" }}
            >
              {2000 + index}
            </span>
          ))}
        </div>
      </ScrollBox>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Growing />
      <Files />
      <div style={{ height: 2000 }} />
      <Reveal dir="ltr" />
      <Reveal dir="rtl" />
    </main>,
  );
}
