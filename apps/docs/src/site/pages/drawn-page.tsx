import type { ComponentType } from "react";
import type { DrawnItem, Variants } from "../../content/item.ts";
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
export function DrawnPage({
  item,
  examples,
  variants: Table,
}: {
  item: DrawnItem;
  examples: Examples;
  /** The table of its variants, for a piece that has some. */
  variants?: ComponentType<{ variants: Variants }>;
}) {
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

      {item.variants && Table ? (
        <Section id="variants" title="Variants">
          <Table variants={item.variants} />
        </Section>
      ) : null}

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
