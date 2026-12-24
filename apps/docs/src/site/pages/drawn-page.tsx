import type { ComponentType } from "react";
import type { DrawnItem, Variants } from "../../content/item.ts";
import { DocsPage } from "../docs-page";
import { InstallTabs } from "../install-tabs";
import { PageFoot } from "../page-foot";
import { PropsTable } from "../props-table";
import {
  accessibilitySection,
  type Examples,
  FirstExample,
  moreExamples,
  motionSection,
  noteSections,
  usageSection,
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
    <DocsPage
      title={item.title}
      lead={item.description}
      wide={<FirstExample item={item} examples={examples} />}
      sections={[
        { id: "installation", title: "Installation", content: <InstallTabs item={item} /> },
        usageSection(item),
        ...noteSections(item.notes),
        ...moreExamples(item, examples),
        ...(item.variants && Table
          ? [{ id: "variants", title: "Variants", content: <Table variants={item.variants} /> }]
          : []),
        {
          id: "props",
          title: "Props",
          content: item.props.map((table) => <PropsTable key={table.component} table={table} />),
        },
        ...accessibilitySection(item.accessibility, item.keyboard),
        ...motionSection(item.motion),
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}
