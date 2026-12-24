import type { HookItem } from "../../content/item.ts";
import { CodeBlock } from "../code-block";
import { DocsPage } from "../docs-page";
import { InstallTabs } from "../install-tabs";
import { PageFoot } from "../page-foot";
import { PropsTable } from "../props-table";
import { P, SubHeading } from "../prose";
import {
  accessibilitySection,
  type Examples,
  FirstExample,
  moreExamples,
  motionSection,
  noteSections,
  usageSection,
} from "./sections";

/** Its types: what it takes and what it returns. */
function Reference({ title, signature, parameters, returns }: HookItem) {
  return (
    <>
      <CodeBlock lang="ts" code={signature} />
      {Object.keys(parameters).length > 0 ? (
        <PropsTable
          table={{ component: title, rows: parameters }}
          caption="Parameters"
          nameHeading="Parameter"
        />
      ) : null}
      <SubHeading>What it returns</SubHeading>
      <P>
        <code className="font-mono text-code">{returns.type}</code>: {returns.description}
      </P>
      {returns.rows ? (
        <PropsTable
          table={{ component: title, rows: returns.rows }}
          caption="The object it returns"
          nameHeading="Name"
        />
      ) : null}
    </>
  );
}

/** The page of a hook. */
export function HookPage({ item, examples }: { item: HookItem; examples: Examples }) {
  return (
    <DocsPage
      title={item.title}
      lead={item.description}
      wide={<FirstExample item={item} examples={examples} />}
      sections={[
        { id: "installation", title: "Installation", content: <InstallTabs item={item} /> },
        usageSection(item),
        ...noteSections(item.notes),
        ...moreExamples(item, examples),
        { id: "reference", title: "Reference", content: <Reference {...item} /> },
        ...accessibilitySection(item.accessibility),
        ...motionSection(item.motion),
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}
