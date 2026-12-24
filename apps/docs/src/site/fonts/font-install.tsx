import { REGISTRY_URL } from "../../content/site.ts";
import { CodeBlock } from "../code-block";
import { InlineCode, P } from "../prose";
import { Tabs } from "../tabs";
import { cssSnippet, type FontUse, nextSnippet, npmSnippet, rulesSnippet } from "./install";

/** Three ways to bring a font, or all fonts of a pairing, into an app. */
export function FontInstall({ id, uses }: { id: string; uses: readonly FontUse[] }) {
  const it = uses.length > 1 ? "them" : "it";
  return (
    <Tabs
      label="Installation"
      items={[
        {
          title: "CLI",
          content: (
            <div className="flex flex-col gap-3">
              <CodeBlock lang="bash" code={`npx shadcn@latest add ${REGISTRY_URL}/${id}.json`} />
              <P>
                The CLI loads {it} with <InlineCode>next/font</InlineCode> in Next.js and from npm
                elsewhere, and sets the text in {it}.
              </P>
            </div>
          ),
        },
        {
          title: "Next.js",
          content: (
            <div className="flex flex-col gap-3">
              <CodeBlock lang="tsx" title="app/layout.tsx" code={nextSnippet(uses)} />
              <CodeBlock lang="css" title="app/globals.css" code={rulesSnippet(uses)} />
            </div>
          ),
        },
        {
          title: "npm",
          content: (
            <div className="flex flex-col gap-3">
              <CodeBlock lang="bash" code={npmSnippet(uses)} />
              <CodeBlock lang="css" title="Your stylesheet" code={cssSnippet(uses)} />
            </div>
          ),
        },
      ]}
    />
  );
}
