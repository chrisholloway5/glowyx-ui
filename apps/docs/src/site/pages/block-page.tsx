import type { BlockItem } from "../../content/item.ts";
import { BlockFiles, readBlockFiles } from "../block-files";
import { BlockPreview } from "../block-preview";
import { CodeBlock } from "../code-block";
import { ComponentLinks } from "../component-links";
import { DocsPage } from "../docs-page";
import { BlockInstallTabs } from "../install-tabs";
import { PageFoot } from "../page-foot";
import { InlineCode, P, TextWithCode } from "../prose";
import { importedNames, pieceWith } from "../public-names";
import { accessibilitySection, motionSection, noteSections } from "./sections";

/** How to render a block, imported from where the CLI puts it. */
export function blockUsage(id: string): string {
  const name = id.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());
  return `import { ${name} } from "@/components/${id}/${id}";

export default function Page() {
  return (
    <main>
      <${name} />
    </main>
  );
}`;
}

/** The pieces that a block's files import, by title. */
function importedBy(files: readonly { code: string }[]): string[] {
  const pieces = files.flatMap(({ code }) => importedNames(code, "glowyx-ui")).map(pieceWith);
  return [...new Set(pieces)].sort((a, b) => a.title.localeCompare(b.title)).map(({ id }) => id);
}

/** The page of a section or a page to copy. */
export function BlockPage({ item }: { item: BlockItem }) {
  const files = readBlockFiles(item.id);
  return (
    <DocsPage
      title={item.title}
      lead={item.description}
      wide={
        <BlockPreview
          id={item.id}
          label={`${item.title} preview`}
          code={<BlockFiles files={files} />}
        />
      }
      sections={[
        { id: "installation", title: "Installation", content: <BlockInstallTabs block={item} /> },
        {
          id: "usage",
          title: "Usage",
          content: (
            <>
              <CodeBlock lang="tsx" code={blockUsage(item.id)} />
              <P>
                The CLI puts the block at that path. If you copied its files yourself, import it
                from the folder you put them in, such as{" "}
                <InlineCode>{`./${item.id}/${item.id}`}</InlineCode>.
              </P>
            </>
          ),
        },
        {
          id: "built-with",
          title: "Built with",
          content: item.builtWith ? (
            <ul className="list-disc ps-5 leading-7">
              {item.builtWith.map(({ region, components }) => (
                <li key={region}>
                  {region}: <ComponentLinks slugs={components} />
                </li>
              ))}
            </ul>
          ) : (
            <P>
              <ComponentLinks slugs={importedBy(files)} />.
            </P>
          ),
        },
        {
          id: "make-it-yours",
          title: "Make it yours",
          content: item.makeItYours.map(({ text, code, lang }) => (
            <div key={text} className="flex flex-col gap-3">
              <P>
                <TextWithCode>{text}</TextWithCode>
              </P>
              {code ? <CodeBlock lang={lang ?? "tsx"} code={code} /> : null}
            </div>
          )),
        },
        ...noteSections(item.notes),
        ...accessibilitySection(item.accessibility, item.keyboard),
        ...motionSection(item.motion),
      ]}
      foot={<PageFoot item={item} />}
    />
  );
}
