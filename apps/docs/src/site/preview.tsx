import type { ReactNode } from "react";
import { CodeFile } from "./code-file";
import { exampleCode } from "./code-files";
import { ExampleFrame } from "./example-frame";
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
          content: <ExampleFrame>{children}</ExampleFrame>,
        },
        {
          title: "Code",
          content: <CodeFile path={exampleCode(exampleKey)} title={`${exampleKey}.tsx`} />,
        },
      ]}
    />
  );
}
