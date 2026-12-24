import { CodeBlock } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type codeBlock from "../content/items/code-block.ts";

const code = `const garden = "north";
const beds = 4;
plant(garden, beds);`;

export default function CodeBlockVariant({
  lineNumbers,
  mark,
  header,
  ...props
}: CombinationOf<typeof codeBlock>) {
  const shared = {
    ...props,
    lineNumbers: lineNumbers === "on",
    label: "How to plant",
    className: "w-72 max-w-full",
  };
  if (header === "tabs") {
    const files = [
      { title: "plant.ts", code, language: "ts" },
      { title: "beds.json", code: "[1, 2, 3, 4]", language: "json" },
    ];
    return <CodeBlock {...shared} files={files} />;
  }
  return (
    <CodeBlock
      {...shared}
      code={code}
      language="ts"
      title={header === "title" ? "plant.ts" : undefined}
      {...(mark !== "none" && { markLines: "2", markTone: mark })}
    />
  );
}
