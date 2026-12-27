import type { ComponentType } from "react";
import type { BlockItem, DrawnItem, HookItem, Key, Note, StylesItem } from "../../content/item.ts";
import { usageSnippet } from "../../content/snippets.ts";
import { CodeBlock } from "../code-block";
import type { DocsSection } from "../docs-page";
import { Preview } from "../preview";
import { KeyboardTable } from "../props-table";
import { P, SubHeading, TextWithCode } from "../prose";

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

interface ExampleProps {
  item: WithExamples;
  name: string;
  label: string;
  examples: Examples;
}

function Example({ item, name, label, examples }: ExampleProps) {
  const Shown = examples[name];
  if (!Shown) throw new Error(`The route doesn't import the example "${name}"`);
  return (
    <Preview piece={item.id} exampleKey={name} label={label}>
      <Shown />
    </Preview>
  );
}

/** The example that opens the page of a piece without a live panel. */
export function FirstExample({ item, examples }: { item: WithExamples; examples: Examples }) {
  return (
    <Example
      item={item}
      name={item.examples[0]}
      label={`${item.title} example`}
      examples={examples}
    />
  );
}

/** All examples but the one that opens the page, for a piece that has more. `null`: something else opens it. */
export function moreExamples(
  item: WithExamples,
  examples: Examples,
  opening: string | null = item.examples[0],
): DocsSection[] {
  const more = item.examples.filter((key) => key !== opening);
  if (more.length === 0) return [];
  const content = more.map((key) => {
    const title = exampleTitle(key, item);
    return (
      <div key={key} className="flex min-w-0 flex-col gap-3">
        <SubHeading>{title}</SubHeading>
        <Example item={item} name={key} label={`${title} example`} examples={examples} />
      </div>
    );
  });
  return [{ id: "examples", title: "Examples", content }];
}

export const usageSection = (item: DrawnItem | HookItem): DocsSection => ({
  id: "usage",
  title: "Usage",
  content: <CodeBlock lang="tsx" code={usageSnippet(item)} />,
});

export const noteSections = (notes: readonly Note[] = []): DocsSection[] =>
  notes.map(({ id, title, text, code, lang }) => ({
    id,
    title,
    content: (
      <>
        <P>
          <TextWithCode>{text}</TextWithCode>
        </P>
        {code ? <CodeBlock lang={lang ?? "tsx"} code={code} /> : null}
      </>
    ),
  }));

/** What to change in a copy, and where. */
export const makeItYoursSection = (changes: BlockItem["makeItYours"]): DocsSection => ({
  id: "make-it-yours",
  title: "Make it yours",
  content: changes.map(({ text, code, lang }) => (
    <div key={text} className="flex flex-col gap-3">
      <P>
        <TextWithCode>{text}</TextWithCode>
      </P>
      {code ? <CodeBlock lang={lang ?? "tsx"} code={code} /> : null}
    </div>
  )),
});

export function accessibilitySection(
  text: string | undefined,
  keyboard?: readonly Key[],
): DocsSection[] {
  if (!text) return [];
  const content = (
    <>
      {keyboard ? <KeyboardTable keys={keyboard} /> : null}
      <P>
        <TextWithCode>{text}</TextWithCode>
      </P>
    </>
  );
  return [{ id: "accessibility", title: "Keyboard and accessibility", content }];
}

export function motionSection(text: string | undefined): DocsSection[] {
  if (!text) return [];
  const content = (
    <P>
      <TextWithCode>{text}</TextWithCode>
    </P>
  );
  return [{ id: "motion", title: "Motion and performance", content }];
}
