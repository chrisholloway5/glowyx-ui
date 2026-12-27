import { cn } from "cn";
import {
  AnchorHeading,
  Callout,
  CalloutContent,
  CodeBlock,
  Container,
  type ContainerProps,
  CopyButton,
  Heading,
  Link,
  ScrollBox,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { ApiCalls } from "./api-reference-page-calls";
import {
  type ApiLanguage,
  exampleOf,
  languages as ourLanguages,
  requestOf,
} from "./api-reference-page-code";
import {
  type ApiAnswer,
  type ApiBasic,
  type ApiCall,
  type ApiResource,
  base as ourBase,
  basics as ourBasics,
  credential as ourCredential,
  labels as ourLabels,
  resources as ourResources,
  text,
} from "./api-reference-page-data";
import { ApiFields, ApiFold, ApiWords } from "./api-reference-page-fields";
import { ApiMethodSign } from "./api-reference-page-method";
import { ApiOpener } from "./api-reference-page-opener";
import { ApiCode } from "./api-reference-page-tabs";

export interface ApiReferencePageProps extends Omit<ContainerProps, "title" | "children" | "size"> {
  title?: string;
  lead?: ReactNode;
  /** Every call, by what it is about. `fromOpenApi` writes them from your OpenAPI file. */
  resources?: readonly ApiResource[];
  /** Draws this one alone, by its id. The list keeps all, and leads to the `href` of the others. */
  only?: string;
  /** Before every path. */
  base?: string;
  /** The header that signs a call, with a key that harms nobody. */
  credential?: { name: string; value: string } | null;
  /** What holds for all calls. */
  basics?: readonly ApiBasic[];
  /** The languages of the requests, the first of them shown until somebody chooses. */
  languages?: readonly ApiLanguage[];
  /** At the end, such as Documentation Footer. */
  foot?: ReactNode;
  /** For a layout that has a `main` already: the page then brings none. Default false. */
  inMain?: boolean;
  headingLevel?: 1 | 2 | 3;
  labels?: Partial<typeof ourLabels>;
}

/** An address stops a little below the header. The heading's own margin would count that a second time. */
const landing = "[&>:is(h1,h2,h3,h4,h5,h6)]:scroll-mt-5!";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** Every call of an interface: what goes in and what comes back, with the code beside it. */
export function ApiReferencePage({
  title = text.title,
  lead = text.lead,
  resources = ourResources,
  only,
  base = ourBase,
  credential = ourCredential,
  basics = ourBasics,
  languages = ourLanguages,
  foot,
  inMain = false,
  headingLevel = 1,
  labels: ownLabels,
  className,
  ...props
}: ApiReferencePageProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const shown = resources.filter(({ id }) => only === undefined || id === only);
  const groups = [
    ...(basics.length > 0
      ? [
          {
            title: labels.basics,
            isHere: true,
            entries: basics.map(({ id, title: name }) => ({ id, title: name, href: `#${id}` })),
          },
        ]
      : []),
    ...resources.map((resource) => {
      const isHere = shown.includes(resource);
      return {
        title: resource.title,
        isHere,
        entries: resource.calls.map(({ id, title: name, method, gone }) => ({
          id,
          title: name,
          method,
          href: `${isHere ? "" : (resource.href ?? "")}#${id}`,
          isGone: gone !== undefined,
        })),
      };
    }),
  ].filter(({ entries }) => entries.length > 0);
  const Main = inMain ? "div" : "main";
  const mainId = inMain ? "api-text" : "main";
  const levelOf = (deeper: number) => Math.min(headingLevel + deeper, 6) as Level;

  return (
    <Container
      size="xl"
      data-slot="api-reference"
      {...props}
      className={cn(
        "[--api-top:var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))]",
        groups.length > 0 &&
          "lg:grid lg:grid-cols-[min(16rem,22vw)_minmax(0,1fr)] lg:gap-x-10 xl:gap-x-14 print:block",
        className,
      )}
    >
      <ApiOpener />
      {groups.length > 0 && (
        <ApiCalls
          groups={groups}
          title={title}
          skipTo={`#${mainId}`}
          labels={{
            calls: labels.calls,
            skipCalls: labels.skipCalls,
            close: labels.close,
            isGone: labels.isGone,
          }}
        />
      )}
      <Main id={mainId} className="block min-w-0 pt-8 pb-12 [container:api/inline-size] xl:pt-10">
        <Heading level={headingLevel} size="title-xl">
          {title}
        </Heading>
        {lead && (
          <p className="mt-3 max-w-2xl text-pretty text-lg/7 text-muted-foreground wrap-break-word">
            {lead}
          </p>
        )}
        {base && (
          <p className="mt-4 flex min-w-0 items-center gap-1">
            <code dir="ltr" className="min-w-0 font-mono text-sm wrap-anywhere">
              {base}
            </code>
            <CopyButton
              value={base}
              size="sm"
              label={labels.copyBase}
              copiedLabel={labels.copied}
              errorLabel={labels.notCopied}
              className="print:hidden noscript:hidden"
            />
          </p>
        )}
        {basics.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-x-10 gap-y-8 @3xl/api:grid-cols-3">
            {basics.map(({ id, title: name, text: words }) => (
              <section
                key={id}
                aria-labelledby={id}
                className="min-w-0 border-border border-t pt-5"
              >
                <Heading level={levelOf(1)} size="title-sm" id={id}>
                  {name}
                </Heading>
                <p className="mt-1.5 text-pretty text-muted-foreground text-sm/6 wrap-break-word">
                  <ApiWords>{words}</ApiWords>
                </p>
              </section>
            ))}
          </div>
        )}
        {shown.map((resource) => (
          <section key={resource.id} aria-labelledby={resource.id} className="mt-16">
            <AnchorHeading
              level={levelOf(1)}
              size="title-lg"
              id={resource.id}
              className={landing}
              copyLabel={labels.copyLink}
              copiedLabel={labels.copied}
              errorLabel={labels.notCopied}
            >
              {resource.title}
            </AnchorHeading>
            {resource.text && (
              <p className="mt-2 max-w-2xl text-pretty text-muted-foreground wrap-break-word">
                <ApiWords>{resource.text}</ApiWords>
              </p>
            )}
            <div className="mt-8">
              {resource.calls.map((call) => (
                <Call
                  key={call.id}
                  {...{ call, base, credential, languages, labels }}
                  level={levelOf(2)}
                  partLevel={levelOf(3)}
                />
              ))}
            </div>
          </section>
        ))}
        {foot}
      </Main>
    </Container>
  );
}

interface CallProps {
  call: ApiCall;
  base: string;
  credential: { name: string; value: string } | null;
  languages: readonly ApiLanguage[];
  labels: typeof ourLabels;
  level: Level;
  partLevel: Level;
}

/** A call: what it does and takes at the start, and its code at the end, which stays in sight beside it. */
function Call({ call, base, credential, languages, labels, level, partLevel }: CallProps) {
  const { id, title, method, path, text: words, right, answers, deprecated, gone } = call;
  const parts = [
    { name: "path", title: labels.inPath, fields: call.inPath },
    { name: "query", title: labels.inQuery, fields: call.inQuery },
    { name: "header", title: labels.inHeaders, fields: call.inHeaders },
    { name: "body", title: labels.body, fields: call.body },
  ];
  return (
    <section
      aria-labelledby={id}
      className="grid grid-cols-1 gap-x-12 gap-y-8 border-border border-t py-10 @4xl/api:grid-cols-2 print:block"
    >
      <div className="min-w-0">
        <AnchorHeading
          level={level}
          size="title-md"
          id={id}
          className={landing}
          copyLabel={labels.copyLink}
          copiedLabel={labels.copied}
          errorLabel={labels.notCopied}
        >
          {title}
        </AnchorHeading>
        <p className="mt-3 flex min-w-0 items-baseline gap-2.5">
          <ApiMethodSign method={method} />
          <code
            dir="ltr"
            className={cn(
              "min-w-0 font-mono text-sm wrap-anywhere",
              gone && "line-through decoration-muted-foreground",
            )}
          >
            {path}
          </code>
        </p>
        {gone && (
          <Callout tone="warning" toneLabel={null} className="mt-4">
            <CalloutContent>
              {labels.gone(gone.since)}{" "}
              {gone.use && (
                <>
                  {labels.instead} <Link href={gone.use.href}>{gone.use.label}</Link>
                </>
              )}
            </CalloutContent>
          </Callout>
        )}
        {deprecated && !gone && (
          <Callout tone="warning" toneLabel={null} className="mt-4">
            <CalloutContent>
              {labels.deprecated}.{" "}
              {typeof deprecated === "string" && (
                <>
                  {labels.instead} <ApiWords>{deprecated}</ApiWords>
                </>
              )}
            </CalloutContent>
          </Callout>
        )}
        {words && (
          <p className="mt-4 text-pretty wrap-break-word">
            <ApiWords>{words}</ApiWords>
          </p>
        )}
        {right && (
          <p className="mt-2 text-muted-foreground text-sm wrap-anywhere">
            {labels.right}{" "}
            <code dir="ltr" className="font-mono text-foreground">
              {right}
            </code>
          </p>
        )}
        {parts.map(
          ({ name, title: heading, fields }) =>
            fields &&
            fields.length > 0 && (
              <div key={name} className="mt-8">
                <Heading level={partLevel} size="title-sm" className="mb-2">
                  {heading}
                </Heading>
                <ApiFields fields={fields} at={`${id}.${name}`} labels={labels} />
              </div>
            ),
        )}
        {answers.length > 0 && (
          <div className="mt-8">
            <Heading level={partLevel} size="title-sm" className="mb-2">
              {labels.answers}
            </Heading>
            <ul className="m-0 list-none p-0">
              {answers.map(({ status, text: what, fields = [] }) => (
                <li key={status} className="border-border border-t py-3 first:border-t-0">
                  <p className="flex min-w-0 items-baseline gap-3 text-sm/6">
                    <span className="shrink-0 font-medium font-mono tabular-nums">{status}</span>
                    <span className="min-w-0 text-pretty wrap-break-word">
                      <ApiWords>{what}</ApiWords>
                    </span>
                  </p>
                  {fields.length > 0 && (
                    <ApiFold name={labels.fieldsOf(fields.length, labels.answerName(status))}>
                      <ApiFields fields={fields} at={`${id}.${status}`} labels={labels} />
                    </ApiFold>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {!gone && (
        // As high as the call, so that the code in it stays in sight for as long as the call does.
        <div className="min-w-0 print:mt-6">
          <ScrollBox
            axis="y"
            label={labels.codeOf(title)}
            className="@4xl/api:sticky @4xl/api:top-[calc(var(--api-top)+1.5rem)] @4xl/api:max-h-[calc(100dvh-var(--api-top)-3rem)] rounded-(--glowyx-radius-card,--theme(--radius-xl)) print:max-h-none! print:overflow-visible!"
          >
            <div className="grid grid-cols-1 gap-4">
              {languages.length > 0 && (
                <ApiCode
                  title={labels.request}
                  label={labels.languages}
                  choice="api-language"
                  tabs={languages.map(({ name, language, write }) => ({
                    name,
                    content: (
                      <CallCode
                        code={write(requestOf(call, base, credential))}
                        language={language}
                        name={name}
                        labels={labels}
                      />
                    ),
                  }))}
                />
              )}
              {answers.length > 0 && (
                <ApiCode
                  title={labels.answer}
                  label={labels.statuses}
                  tabs={answers.map((answer) => ({
                    name: String(answer.status),
                    content: <Answer answer={answer} labels={labels} />,
                  }))}
                />
              )}
            </div>
          </ScrollBox>
        </div>
      )}
    </section>
  );
}

function Answer({ answer, labels }: { answer: ApiAnswer; labels: typeof ourLabels }) {
  const { status, fields, example, kind } = answer;
  const body = example ?? (fields && exampleOf(fields));
  if (body === undefined)
    return (
      <p className="px-4 py-3 text-muted-foreground text-sm">
        {kind ? labels.kind(kind) : labels.empty}
      </p>
    );
  return (
    <CallCode
      code={JSON.stringify(body, null, 2)}
      language="json"
      name={`${labels.answer}, ${status}`}
      labels={labels}
    />
  );
}

interface CodeProps {
  code: string;
  language: string | undefined;
  name: string;
  labels: typeof ourLabels;
}

/** Drawn and coloured where the page is drawn: on a server, no highlighter goes to the browser. */
const CallCode = ({ code, language, name, labels }: CodeProps) => (
  <CodeBlock
    surface="plain"
    size="sm"
    code={code}
    language={language}
    label={name}
    labels={{ copy: labels.copyCode, copied: labels.copied, notCopied: labels.notCopied }}
  />
);
