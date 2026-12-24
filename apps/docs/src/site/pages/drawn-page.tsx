import type { ComponentType } from "react";
import type { DrawnItem, Variants } from "../../content/item.ts";
import { DocsPage } from "../docs-page";
import { InstallTabs } from "../install-tabs";
import { PageFoot } from "../page-foot";
import { PropsTable, propsTableId } from "../props-table";
import { PieceFacts, PieceNeighbours, PiecePath } from "./piece-parts";
import {
  accessibilitySection,
  type Examples,
  FirstExample,
  moreExamples,
  motionSection,
  noteSections,
  usageSection,
} from "./sections";

/** The live panel of a piece, as its route hands it over. */
export interface PanelOfPage {
  Panel: ComponentType;
  /** The example that it draws, or "usage", or "playground". */
  scene: string;
  /** By part, then by prop: the id of the control. */
  controls: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/**
 * The page of a component, a chart, an effect or an icon. It opens on the live panel, whose code is the
 * piece's usage. A piece with nothing to set opens on its first example.
 */
export function DrawnPage({
  item,
  examples,
  variants: Table,
  panel,
}: {
  item: DrawnItem;
  examples: Examples;
  /** The table of its variants, for a piece that has some. */
  variants?: ComponentType<{ variants: Variants }>;
  panel?: PanelOfPage;
}) {
  return (
    <DocsPage
      path={<PiecePath item={item} />}
      title={item.title}
      lead={item.description}
      facts={<PieceFacts item={item} />}
      wide={panel ? <panel.Panel /> : <FirstExample item={item} examples={examples} />}
      sections={[
        { id: "installation", title: "Installation", content: <InstallTabs item={item} /> },
        ...(panel ? [] : [usageSection(item)]),
        ...(item.variants && Table
          ? [{ id: "variants", title: "Variants", content: <Table variants={item.variants} /> }]
          : []),
        ...moreExamples(item, examples, panel?.scene),
        {
          id: "props",
          title: "Props",
          content: item.props.map((table) => (
            <PropsTable
              key={table.component}
              id={propsTableId(table.component)}
              table={table}
              tryIt={panel?.controls[table.component]}
            />
          )),
        },
        ...noteSections(item.notes),
        ...accessibilitySection(item.accessibility, item.keyboard),
        ...motionSection(item.motion),
      ]}
      foot={
        <>
          <PieceNeighbours item={item} />
          <PageFoot item={item} />
        </>
      }
    />
  );
}
