import { blocks } from "../blocks";
import { readBlockFiles } from "./block-files";
import { BlockFrame } from "./block-frame";
import { CodeBlock } from "./code-block";
import { Tabs } from "./tabs";

/** A block running live, with a Code tab that shows its files exactly as they are. */
export function BlockPreview({
  slug,
  files,
  label,
}: {
  slug: string;
  files: string[];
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
          content: (
            <div className="flex flex-col gap-3">
              {readBlockFiles({ slug, files }).map(({ name, code }) => (
                <CodeBlock key={name} title={name} lang="tsx" code={code} />
              ))}
            </div>
          ),
        },
      ]}
    />
  );
}
