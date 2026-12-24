import type { DrawnItem } from "../../content/item.ts";
import { InstallTabs } from "../install-tabs";
import { PropsTable } from "../props-table";
import { PageHeader, Section } from "../prose";
import {
  Accessibility,
  type Examples,
  FirstExample,
  MoreExamples,
  Motion,
  Notes,
  Usage,
} from "./sections";

/** The page of a component, a chart, an effect or an icon. */
export function DrawnPage({ item, examples }: { item: DrawnItem; examples: Examples }) {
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

      <Section id="props" title="Props">
        {item.props.map((table) => (
          <PropsTable key={table.component} table={table} />
        ))}
      </Section>

      <Accessibility keyboard={item.keyboard} text={item.accessibility} />
      <Motion text={item.motion} />
    </div>
  );
}
