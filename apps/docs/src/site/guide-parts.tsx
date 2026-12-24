import type { ReactNode } from "react";
import { type GuideSlug, guideHref } from "../content/guides.ts";
import { type Lang, type RecipeName, readSnippet, recipes, type Step } from "../content/recipes.ts";
import { HelloStill } from "../guides/hello-still";
import { CodeBlock, type CodeLang } from "./code-block";
import { ComponentLinks } from "./component-links";
import { CommandWords, InstallCommand } from "./install-command";
import { pageAt } from "./page-metadata";
import { P, TextLink, TextWithCode } from "./prose";

/** A link to a guide, or to a part of one. */
export function GuideLink({
  to,
  hash,
  children,
}: {
  to: GuideSlug;
  hash?: string;
  children: ReactNode;
}) {
  return <TextLink href={`${guideHref(to)}${hash ? `#${hash}` : ""}`}>{children}</TextLink>;
}

/** A link to any other page of the site, or to another site. */
export function A({ href, children }: { href: string; children: ReactNode }) {
  return <TextLink href={href}>{children}</TextLink>;
}

/** Shows what leads to a page of the site as soon as that page has its words. */
export function WhenThere({
  path,
  children,
  instead = null,
}: {
  path: string;
  children: ReactNode;
  instead?: ReactNode;
}) {
  return pageAt(path).soon ? instead : children;
}

export function List({ children }: { children: ReactNode }) {
  return (
    <ul className="flex max-w-[36rem] list-disc text-pretty flex-col gap-2 ps-5 leading-7 marker:text-muted-foreground">
      {children}
    </ul>
  );
}

/** More names than this are a list to open, so that the text around them can still be read. */
const NAMES = 24;

/** Pieces by their names, each a link, as a part of a sentence. */
export function Names({ ids }: { ids: readonly string[] }) {
  if (ids.length <= NAMES) return <ComponentLinks slugs={ids} />;
  return (
    <details className="inline-block max-w-full align-top open:block">
      <summary className="cursor-pointer rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring">
        all {ids.length} by name
      </summary>
      <ComponentLinks slugs={ids} />
    </details>
  );
}

const langs: Record<string, CodeLang> = {
  tsx: "tsx",
  ts: "ts",
  mjs: "ts",
  css: "css",
  html: "html",
};

/** A file of src/snippets as it stands. */
export function Snippet({
  file,
  title,
}: {
  file: string;
  /** What the file is called in the reader's project. */
  title?: string;
}) {
  const lang = langs[file.slice(file.lastIndexOf(".") + 1)];
  if (!lang) throw new Error(`No language for ${file}`);
  return <CodeBlock lang={lang} code={readSnippet(file)} title={title} />;
}

function StepBody({ step, number }: { step: Step; number: number }) {
  if ("run" in step) {
    return (
      <InstallCommand
        command={step.run}
        what={`the command of step ${number}`}
        choice={number === 1}
      />
    );
  }
  const lang: Lang = step.lang;
  return (
    <CodeBlock lang={lang} code={step.code} title={"write" in step ? step.write : step.insert} />
  );
}

/** Steps with their numbers in the gutter. The heading says the number to a screen reader. */
export function Steps({
  steps,
}: {
  steps: readonly { title: string; note?: ReactNode; body: ReactNode }[];
}) {
  return (
    <ol className="flex flex-col gap-8">
      {steps.map(({ title, note, body }, i) => (
        <li key={title} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-y-3">
          <span
            aria-hidden="true"
            className="font-extrabold font-stretch-expanded text-lg text-muted-foreground"
          >
            {i + 1}
          </span>
          <h3 className="wrap-break-word font-semibold text-lg">
            <span className="sr-only">Step {i + 1}: </span>
            {title}
          </h3>
          <div className="col-start-2 flex flex-col gap-3">
            {note ? <P>{note}</P> : null}
            {body}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** One way to set up an app, from content/recipes.ts, and what it shows in the end. */
export function Recipe({
  name,
  again,
}: {
  name: RecipeName;
  /** The picture is on the page already. */
  again?: boolean;
}) {
  const { steps, start } = recipes[name];
  return (
    <>
      <Steps
        steps={(steps as readonly Step[]).map((step, i) => ({
          title: step.title,
          note: step.note && <TextWithCode>{step.note}</TextWithCode>,
          body: <StepBody step={step} number={i + 1} />,
        }))}
      />
      <P>
        Run <CommandWords command={start} /> and open the address it prints. You should see “It
        glows” and a Carry on button, with soft colours moving behind them.
        {again ? null : " Here it is, held still:"}
      </P>
      {again ? null : (
        <div inert aria-hidden="true" className="overflow-hidden rounded-lg border border-border">
          <HelloStill />
        </div>
      )}
    </>
  );
}
