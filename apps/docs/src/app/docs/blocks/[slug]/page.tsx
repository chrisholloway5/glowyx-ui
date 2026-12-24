import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { blockDocs } from "../../../../content/blocks";
import type { BlockDoc } from "../../../../content/types";
import { BlockPreview } from "../../../../site/block-preview";
import { CodeBlock } from "../../../../site/code-block";
import { ComponentLinks } from "../../../../site/component-links";
import { BlockInstallTabs } from "../../../../site/install-tabs";
import { KeyboardTable } from "../../../../site/props-table";
import { InlineCode, P, PageHeader, Section, TextWithCode } from "../../../../site/prose";

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return blockDocs.map((doc) => ({ slug: doc.slug }));
}

function findDoc(slug: string): BlockDoc {
  const doc = blockDocs.find((entry) => entry.slug === slug);
  if (!doc) notFound();
  return doc;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const doc = findDoc((await params).slug);
  return { title: doc.title, description: doc.description };
}

export default async function BlockPage({ params }: { params: Params }) {
  const doc = findDoc((await params).slug);

  return (
    <div className="flex flex-col gap-14">
      {/* As wide as the page lets it, so the block's widest layout fits. */}
      <div className="flex flex-col gap-8">
        <PageHeader title={doc.title}>{doc.description}</PageHeader>
        <BlockPreview slug={doc.slug} files={doc.files} label={`${doc.title} preview`} />
      </div>

      <Section id="installation" title="Installation">
        <BlockInstallTabs block={doc} />
      </Section>

      <Section id="usage" title="Usage">
        <CodeBlock lang="tsx" code={doc.usage} />
        <P>
          The CLI puts the block at that path. If you copied its files yourself, import it from the
          folder you put them in, such as{" "}
          <InlineCode>{`./${doc.slug}/${doc.files[0]?.replace(/\.tsx$/, "")}`}</InlineCode>.
        </P>
      </Section>

      <Section id="built-with" title="Built with">
        <ul className="list-disc ps-5 leading-7">
          {doc.builtWith.map(({ region, components }) => (
            <li key={region}>
              {region}: <ComponentLinks slugs={components} />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="make-it-yours" title="Make it yours">
        {doc.makeItYours.map(({ text, code, lang }) => (
          <div key={text} className="flex flex-col gap-3">
            <P>
              <TextWithCode>{text}</TextWithCode>
            </P>
            {code ? <CodeBlock lang={lang ?? "tsx"} code={code} /> : null}
          </div>
        ))}
      </Section>

      <Section id="accessibility" title="Keyboard and accessibility">
        <KeyboardTable keys={doc.keyboard} />
        <P>{doc.accessibility}</P>
      </Section>

      <Section id="motion" title="Motion and performance">
        <P>{doc.motion}</P>
      </Section>
    </div>
  );
}
