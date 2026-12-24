import { CodeBlock } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = `const a = 1;
const route = ["${Array(20).fill("harbour").join('", "')}"];
const b = 2;`;

function Blocks() {
  return (
    <div style={{ width: 400, display: "grid", gap: 24, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <CodeBlock code={long} language="ts" title="long.ts" markLines="1" lineNumbers />
      <CodeBlock code="npm install" language="bash" label="Short" />
      <CodeBlock
        label="Wrapped"
        code={`if (ready) {\n    ${"harbour ".repeat(20)}\n}`}
        lineNumbers
        wrap
      />
      <CodeBlock
        label="Tabs"
        files={[
          { title: "one.ts", code: long, language: "ts" },
          { title: "two.ts", code: long, language: "ts" },
        ]}
      />
      <div dir="rtl">
        <CodeBlock code={'const a = "one";'} language="ts" title="one.ts" lineNumbers />
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Blocks />);
