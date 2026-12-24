import type { ReactNode } from "react";
import { CodeFile } from "./code-file";
import { exampleCode } from "./code-files";
import { Tabs } from "./tabs";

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
            <div className="flex min-h-52 items-center justify-center rounded-lg border border-border bg-background p-6 sm:p-10">
              {children}
            </div>
          ),
        },
        {
          title: "Code",
          content: <CodeFile path={exampleCode(exampleKey)} title={`${exampleKey}.tsx`} />,
        },
      ]}
    />
  );
}
