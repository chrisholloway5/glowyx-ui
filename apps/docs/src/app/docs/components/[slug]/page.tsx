import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { componentDocs } from "../../../../content/components";
import { usageSnippet } from "../../../../content/snippets";
import type { ComponentDoc } from "../../../../content/types";
import { CodeBlock } from "../../../../site/code-block";
import { InstallTabs } from "../../../../site/install-tabs";
import { Preview } from "../../../../site/preview";
import { KeyboardTable, PropsTable } from "../../../../site/props-table";
import { P, PageHeader, Section, SubHeading, TextWithCode } from "../../../../site/prose";

type Params = Promise<{ slug: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return componentDocs.map((doc) => ({ slug: doc.slug }));
}

function findDoc(slug: string): ComponentDoc {
  const doc = componentDocs.find((entry) => entry.slug === slug);
  if (!doc) notFound();
  return doc;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const doc = findDoc((await params).slug);
  return { title: doc.title, description: doc.description };
}

const exampleTitles: Record<string, string> = { "gradient-text-custom": "Custom colours" };

/** "button-loading" on the button page → "Loading". */
function exampleTitle(key: string, slug: string): string {
  const named = exampleTitles[key];
  if (named) return named;
  const words = key.slice(slug.length + 1).replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export default async function ComponentPage({ params }: { params: Params }) {
  const doc = findDoc((await params).slug);
  const [first, ...more] = doc.examples;
  const usage = usageSnippet(doc);

  return (
    <div className="flex flex-col gap-14">
      <div className="flex max-w-3xl flex-col gap-8">
        <PageHeader title={doc.title}>{doc.description}</PageHeader>
        {first ? <Preview exampleKey={first} label={`${doc.title} example`} /> : null}
      </div>

      <Section id="installation" title="Installation">
        <InstallTabs doc={doc} />
      </Section>

      <Section id="usage" title="Usage">
        <CodeBlock lang="tsx" code={usage} />
      </Section>

      {doc.notes?.map((note) => (
        <Section key={note.id} id={note.id} title={note.title}>
          <P>
            <TextWithCode>{note.text}</TextWithCode>
          </P>
          {note.code ? <CodeBlock lang={note.lang ?? "tsx"} code={note.code} /> : null}
        </Section>
      ))}

      {more.length > 0 ? (
        <Section id="examples" title="Examples">
          {more.map((key) => {
            const title = exampleTitle(key, doc.slug);
            return (
              <div key={key} className="flex flex-col gap-3">
                <SubHeading>{title}</SubHeading>
                <Preview exampleKey={key} label={`${title} example`} />
              </div>
            );
          })}
        </Section>
      ) : null}

      <Section id="props" title="Props">
        {doc.props.map((table) => (
          <PropsTable key={table.component} table={table} />
        ))}
      </Section>

      {doc.keyboard || doc.accessibility ? (
        <Section id="accessibility" title="Keyboard and accessibility">
          {doc.keyboard ? <KeyboardTable keys={doc.keyboard} /> : null}
          {doc.accessibility ? <P>{doc.accessibility}</P> : null}
        </Section>
      ) : null}

      {doc.motion ? (
        <Section id="motion" title="Motion and performance">
          <P>{doc.motion}</P>
        </Section>
      ) : null}
    </div>
  );
}
