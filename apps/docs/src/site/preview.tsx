import { readFileSync } from "node:fs";
import { join } from "node:path";
import { examples } from "../examples";
import { CodeBlock } from "./code-block";
import { Tabs } from "./tabs";

/** An example's file, as it is. */
export function readExample(key: string): string {
  return readFileSync(join(process.cwd(), "src", "examples", `${key}.tsx`), "utf8");
}

/** An example running live, with a Code tab that shows its file exactly as it is. */
export function Preview({ exampleKey, label }: { exampleKey: string; label: string }) {
  const Example = examples[exampleKey];
  if (!Example) throw new Error(`No example "${exampleKey}" in src/examples/index.ts`);
  return (
    <Tabs
      label={label}
      items={[
        {
          title: "Preview",
          content: (
            <div className="flex min-h-52 items-center justify-center rounded-lg border border-border bg-background p-6 sm:p-10">
              <Example />
            </div>
          ),
        },
        { title: "Code", content: <CodeBlock lang="tsx" code={readExample(exampleKey)} /> },
      ]}
    />
  );
}
