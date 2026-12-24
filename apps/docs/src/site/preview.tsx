import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { CodeBlock } from "./code-block";
import { MadeUpLinks } from "./made-up-links";
import { Tabs } from "./tabs";

/** An example's file, as it is. */
export function readExample(key: string): string {
  return readFileSync(join(process.cwd(), "src", "examples", `${key}.tsx`), "utf8");
}

/** An example running live, with a Code tab that shows its file exactly as it is. */
export function Preview({
  exampleKey,
  label,
  children,
}: {
  exampleKey: string;
  label: string;
  /** The example itself. */
  children: ReactNode;
}) {
  return (
    <Tabs
      label={label}
      items={[
        {
          title: "Preview",
          content: (
            <MadeUpLinks className="flex min-h-52 items-center justify-center rounded-lg border border-border bg-background p-6 sm:p-10">
              {children}
            </MadeUpLinks>
          ),
        },
        { title: "Code", content: <CodeBlock lang="tsx" code={readExample(exampleKey)} /> },
      ]}
    />
  );
}
