import type { ComponentType } from "react";
import type { DrawnItem, HookItem, Key, Note, StylesItem } from "../../content/item.ts";
import { usageSnippet } from "../../content/snippets.ts";
import { CodeBlock } from "../code-block";
import { Preview } from "../preview";
import { KeyboardTable } from "../props-table";
import { P, Section, SubHeading, TextWithCode } from "../prose";

/** The sections that the pages of several kinds share. */

/** A piece's examples by their keys, as its route imports them. */
export type Examples = Readonly<Record<string, ComponentType>>;

type WithExamples = DrawnItem | HookItem | StylesItem;

/** "button-loading" on the button page → "Loading". */
function exampleTitle(key: string, { id, exampleTitles }: WithExamples): string {
  const titles: Readonly<Record<string, string>> | undefined = exampleTitles;
  const named = titles?.[key];
  if (named) return named;
  const words = key.slice(id.length + 1).replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function Example({ name, label, examples }: { name: string; label: string; examples: Examples }) {
  const Shown = examples[name];
  if (!Shown) throw new Error(`The route doesn't import the example "${name}"`);
  return (
    <Preview exampleKey={name} label={label}>
      <Shown />
    </Preview>
  );
}

/** The example that opens the page. */
export function FirstExample({ item, examples }: { item: WithExamples; examples: Examples }) {
  return <Example name={item.examples[0]} label={`${item.title} example`} examples={examples} />;
}

export function MoreExamples({ item, examples }: { item: WithExamples; examples: Examples }) {
  const more = item.examples.slice(1);
  if (more.length === 0) return null;
  return (
    <Section id="examples" title="Examples">
      {more.map((key) => {
        const title = exampleTitle(key, item);
        return (
          <div key={key} className="flex flex-col gap-3">
            <SubHeading>{title}</SubHeading>
            <Example name={key} label={`${title} example`} examples={examples} />
          </div>
        );
      })}
    </Section>
  );
}

export function Usage({ item }: { item: DrawnItem | HookItem }) {
  return (
    <Section id="usage" title="Usage">
      <CodeBlock lang="tsx" code={usageSnippet(item)} />
    </Section>
  );
}

export function Notes({ notes }: { notes: readonly Note[] | undefined }) {
  return notes?.map((note) => (
    <Section key={note.id} id={note.id} title={note.title}>
      <P>
        <TextWithCode>{note.text}</TextWithCode>
      </P>
      {note.code ? <CodeBlock lang={note.lang ?? "tsx"} code={note.code} /> : null}
    </Section>
  ));
}

export function Accessibility({
  keyboard,
  text,
}: {
  keyboard: readonly Key[] | undefined;
  text: string;
}) {
  return (
    <Section id="accessibility" title="Keyboard and accessibility">
      {keyboard ? <KeyboardTable keys={keyboard} /> : null}
      <P>
        <TextWithCode>{text}</TextWithCode>
      </P>
    </Section>
  );
}

export function Motion({ text }: { text: string | undefined }) {
  if (!text) return null;
  return (
    <Section id="motion" title="Motion and performance">
      <P>
        <TextWithCode>{text}</TextWithCode>
      </P>
    </Section>
  );
}
