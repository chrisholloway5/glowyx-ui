import type { ReactNode } from "react";
import type { BlockItem } from "../../content/item.ts";
import { BlockFiles, readBlockFiles } from "../block-files";
import { BlockPreview } from "../block-preview";
import { CodeBlock } from "../code-block";
import { ComponentLinks } from "../component-links";
import { BlockInstallTabs } from "../install-tabs";
import { InlineCode, P, PageHeader, Section, TextWithCode } from "../prose";
import { importedNames, pieceWith } from "../public-names";
import { Accessibility, Motion, Notes } from "./sections";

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
export function BlockPage({ item, children }: { item: BlockItem; children: ReactNode }) {
  const files = readBlockFiles(item.id);
  return (
    <div className="flex flex-col gap-14">
      {/* As wide as the page lets it, so the block's widest layout fits. */}
      <div className="flex flex-col gap-8">
        <PageHeader title={item.title}>{item.description}</PageHeader>
        <BlockPreview
          id={item.id}
          label={`${item.title} preview`}
          code={<BlockFiles files={files} />}
        >
          {children}
        </BlockPreview>
      </div>

      <Section id="installation" title="Installation">
        <BlockInstallTabs block={item} />
      </Section>

      <Section id="usage" title="Usage">
        <CodeBlock lang="tsx" code={blockUsage(item.id)} />
        <P>
          The CLI puts the block at that path. If you copied its files yourself, import it from the
          folder you put them in, such as <InlineCode>{`./${item.id}/${item.id}`}</InlineCode>.
        </P>
      </Section>

      <Section id="built-with" title="Built with">
        {item.builtWith ? (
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
        )}
      </Section>

      <Section id="make-it-yours" title="Make it yours">
        {item.makeItYours.map(({ text, code, lang }) => (
          <div key={text} className="flex flex-col gap-3">
            <P>
              <TextWithCode>{text}</TextWithCode>
            </P>
            {code ? <CodeBlock lang={lang ?? "tsx"} code={code} /> : null}
          </div>
        ))}
      </Section>

      <Notes notes={item.notes} />
      <Accessibility keyboard={item.keyboard} text={item.accessibility} />
      <Motion text={item.motion} />
    </div>
  );
}
