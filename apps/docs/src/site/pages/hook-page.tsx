import type { HookItem } from "../../content/item.ts";
import { CodeBlock } from "../code-block";
import { InstallTabs } from "../install-tabs";
import { PropsTable } from "../props-table";
import { P, PageHeader, Section, SubHeading } from "../prose";
import {
  Accessibility,
  type Examples,
  FirstExample,
  MoreExamples,
  Motion,
  Notes,
  Usage,
} from "./sections";

/** The page of a hook. */
export function HookPage({ item, examples }: { item: HookItem; examples: Examples }) {
  const { signature, parameters, returns } = item;
  return (
    <div className="flex flex-col gap-14">
      <div className="flex max-w-3xl flex-col gap-8">
        <PageHeader title={item.title}>{item.description}</PageHeader>
        <FirstExample item={item} examples={examples} />
      </div>

      <Section id="installation" title="Installation">
        <InstallTabs item={item} />
      </Section>

      <Usage item={item} />
      <Notes notes={item.notes} />
      <MoreExamples item={item} examples={examples} />

      <Section id="reference" title="Reference">
        <CodeBlock lang="ts" code={signature} />
        {Object.keys(parameters).length > 0 ? (
          <PropsTable
            table={{ component: item.title, rows: parameters }}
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
            table={{ component: item.title, rows: returns.rows }}
            caption="The object it returns"
            nameHeading="Name"
          />
        ) : null}
      </Section>

      {item.accessibility ? <Accessibility keyboard={undefined} text={item.accessibility} /> : null}
      <Motion text={item.motion} />
    </div>
  );
}
