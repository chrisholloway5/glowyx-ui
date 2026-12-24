import { DiffViewer } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = "harbour ".repeat(30).trim();
const before = `const a = 1;\nconst b = "${long}";\nconst c = 3;\nend();\n`;
const after = `const a = 1;\nconst b = "${long} wall";\nconst c = 4;\nend();\n`;
const texts = { before, after, onLineClick: () => {} };

function Scenes() {
  return (
    <div style={{ display: "grid", gap: 24, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <DiffViewer {...texts} title="auto.ts" />
      <DiffViewer before={before} after={after} title="split.ts" layout="split" />
      <DiffViewer before={before} after={after} title="wrapped.ts" layout="split" wrap />
      <DiffViewer
        before={before}
        after={after}
        title="unified.ts"
        layout="unified"
        notes={[{ line: 3, content: "Why four?" }]}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scenes />);
