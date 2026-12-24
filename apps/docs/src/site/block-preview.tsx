import { blocks } from "../blocks";
import { BlockFiles, readBlockFiles } from "./block-files";
import { BlockFrame } from "./block-frame";
import { Tabs } from "./tabs";

/** A block running live, with a Code tab that shows its files exactly as they are. */
export function BlockPreview({
  slug,
  files,
  label,
}: {
  slug: string;
  files: readonly string[];
  label: string;
}) {
  const Block = blocks[slug];
  if (!Block) throw new Error(`No block "${slug}" in src/blocks/index.ts`);
  return (
    <Tabs
      label={label}
      items={[
        {
          title: "Preview",
          content: (
            <BlockFrame fullPage={`/blocks/${slug}/`} label={label}>
              <Block />
            </BlockFrame>
          ),
        },
        {
          title: "Code",
          content: <BlockFiles files={readBlockFiles({ slug, files })} />,
        },
      ]}
    />
  );
}
