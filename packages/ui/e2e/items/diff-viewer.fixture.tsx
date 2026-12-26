import { DiffViewer } from "glowyx-ui";

const long = "harbour ".repeat(30).trim();
const before = `const a = 1;\nconst b = "${long}";\nconst c = 3;\nend();\n`;
const after = `const a = 1;\nconst b = "${long} wall";\nconst c = 4;\nend();\n`;
const texts = { before, after };

export function Files() {
  return (
    <div style={{ display: "grid", gap: 24, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <DiffViewer {...texts} title="auto.ts" onLineClick={() => {}} />
      <DiffViewer {...texts} title="split.ts" layout="split" />
      <DiffViewer {...texts} title="wrapped.ts" layout="split" wrap />
      <DiffViewer
        {...texts}
        title="unified.ts"
        layout="unified"
        notes={[{ line: 3, content: "Why four?" }]}
      />
    </div>
  );
}
