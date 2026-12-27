import type { ReactNode } from "react";
import { readRepo } from "../content/repo.ts";
import { sourceUrl } from "../content/site.ts";
import { codeFile } from "./code/code-file";
import { LateCode } from "./code/late-code";
import { withoutNotes } from "./code/without-notes";
import { Held } from "./held";
import { Tabs } from "./tabs";

const pathOf = (key: string) => `apps/docs/src/examples/${key}.tsx`;

/** An example's file, as a visitor copies it. */
export const readExample = (key: string): string => withoutNotes(readRepo(pathOf(key)));

/** An example running live, with a Code tab that fetches its file. */
export function Preview({
  piece,
  exampleKey,
  label,
  children,
}: {
  /** The piece whose page it is on. */
  piece: string;
  exampleKey: string;
  label: string;
  /** The example itself. */
  children: ReactNode;
}) {
  const path = pathOf(exampleKey);
  const code = readExample(exampleKey);
  return (
    <Tabs
      label={label}
      items={[
        {
          title: "Preview",
          content: (
            <Held
              // What moves without end takes `paused`, and its example has a button for it.
              moves={/\bpaused\b/.test(code)}
              className="flex min-h-52 items-center justify-center rounded-lg border border-border bg-background p-6 sm:p-10"
            >
              {children}
            </Held>
          ),
        },
        {
          title: "Code",
          content: (
            <LateCode
              file={codeFile(piece, path)}
              title={`${exampleKey}.tsx`}
              source={sourceUrl(path)}
              lines={code.trimEnd().split("\n").length}
            />
          ),
        },
      ]}
    />
  );
}
