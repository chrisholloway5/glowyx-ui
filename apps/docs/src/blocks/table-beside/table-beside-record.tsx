import {
  Button,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
  FileItem,
  formatDate,
  formatMoney,
  InlineEdit,
  type InlineEditEditingDetails,
  InlineEditInput,
  InlineEditPreview,
  InlineMessage,
  RecordPanelBody,
  RecordPanelFooter,
  StatusCell,
  useStableCallback,
} from "glowyx-ui";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type {
  labels as ourLabels,
  states as ourStates,
  Tool,
  ToolChange,
} from "./table-beside-data";

export interface ToolRecordProps {
  tool: Tool;
  labels: typeof ourLabels;
  states: typeof ourStates;
  withheld: readonly string[];
  /** Stands above the buttons. */
  note: string | undefined;
  /**
   * Saves a change. `seen` is the tool as it was when somebody began. Rejects with an error whose message says
   * what is wrong. Left out, it can only be read.
   */
  onSave: ((tool: Tool, change: ToolChange, seen?: Tool) => Promise<void>) | undefined;
  /** Whether a field is open with something in it that isn't saved. */
  onWriting: (field: string, isWriting: boolean) => void;
  /** The level of the title of the panel. */
  headingLevel: 2 | 3 | 4;
  currency: string;
  locale: string;
}

/** A price as somebody writes it, "24.50" or "24,50". */
export function readRate(text: string): number | undefined {
  const plain = text.trim().replace(",", ".");
  const rate = /^\d+(\.\d{1,2})?$/.test(plain) ? Number(plain) : Number.NaN;
  return rate > 0 ? rate : undefined;
}

/** What the panel shows of a tool: its facts, some of which can be changed, the last hires and the papers. */
export function ToolRecord({
  tool,
  labels,
  states,
  withheld,
  note,
  onSave,
  onWriting,
  headingLevel,
  currency,
  locale,
}: ToolRecordProps) {
  const uid = useId();
  const Heading = `h${headingLevel + 1}` as "h3";
  const { more } = tool;
  const date = (day: string) => formatDate(day, { locale });
  const price = (value: number) => formatMoney(value, { currency, locale });
  const [problem, setProblem] = useState<string>();
  const [going, setGoing] = useState<string>();
  /** The tool as it was when each field was opened. */
  const seen = useRef<Record<string, Tool>>({});
  // A field that is gone still hears that its change was refused. It holds nobody's words any more.
  const isThere = useRef(false);
  useEffect(() => {
    isThere.current = true;
    return () => {
      isThere.current = false;
    };
  }, []);

  const save = useStableCallback((id: string, change: ToolChange) =>
    onSave?.(tool, change, seen.current[id]),
  );
  const follow = useStableCallback((id: string, isOpen: boolean, hasBegun: boolean) => {
    if (hasBegun) seen.current[id] = tool;
    else if (isThere.current) onWriting(id, isOpen);
  });

  const field = (id: "name" | "rate" | "note", label: string, value: string) => ({
    label,
    value,
    readOnly: onSave === undefined,
    onSave: (text: string) =>
      save(id, id === "rate" ? { rate: readRate(text) ?? tool.rate } : { [id]: text.trim() }),
    onEditingChange: (isOpen: boolean, { reason }: InlineEditEditingDetails) =>
      follow(id, isOpen, reason === "edit"),
    onInput: () => onWriting(id, true),
    size: "md" as const,
    labels: labels.edit,
  });
  const facts: [id: string, term: string, value: ReactNode][] = [
    [
      "name",
      labels.name,
      <InlineEdit
        key="name"
        {...field("name", labels.nameField, tool.name)}
        validate={(text) => (text.trim() ? undefined : labels.needName)}
      />,
    ],
    [
      "state",
      labels.state,
      <StatusCell key="state" tone={states[tool.state].tone}>
        {states[tool.state].label}
      </StatusCell>,
    ],
    ["back", labels.back, tool.back && date(tool.back)],
    ["place", labels.place, tool.place],
    ["group", labels.group, tool.group],
    [
      "rate",
      labels.rate,
      <InlineEdit
        key="rate"
        {...field("rate", labels.rateField, tool.rate.toFixed(2))}
        validate={(text) => (readRate(text) === undefined ? labels.needRate : undefined)}
      >
        {/* A price to read, and a plain number to write. */}
        <InlineEditPreview suppressHydrationWarning>
          {(text) => price(readRate(text) ?? tool.rate)}
        </InlineEditPreview>
        <InlineEditInput inputMode="decimal" />
      </InlineEdit>,
    ],
    ["maker", labels.maker, more?.maker],
    ["serial", labels.serial, more?.serial],
    ["bought", labels.bought, more && date(more.bought)],
    ["nextCheck", labels.nextCheck, more && date(more.nextCheck)],
  ];

  return (
    <>
      <RecordPanelBody className="flex flex-col gap-6">
        <DescriptionList layout="side" termWidth="7.5rem">
          {facts.flatMap(([id, term, value]) =>
            value && !withheld.includes(id) ? (
              <DescriptionItem key={id}>
                <DescriptionTerm>{term}</DescriptionTerm>
                <DescriptionValue suppressHydrationWarning>{value}</DescriptionValue>
              </DescriptionItem>
            ) : (
              []
            ),
          )}
        </DescriptionList>
        {more && (
          <>
            <Part title={labels.note} id={`${uid}-note`} heading={Heading}>
              <InlineEdit
                {...field("note", labels.noteField, more.note)}
                multiline
                placeholder={labels.noNote}
              />
            </Part>
            <Part title={labels.hires} id={`${uid}-hires`} heading={Heading}>
              {more.hires.length === 0 ? (
                <p className="text-muted-foreground text-sm">{labels.noHires}</p>
              ) : (
                <ul className="divide-y divide-border text-sm">
                  {more.hires.map(({ id, who, from, to }) => (
                    <li key={id} className="flex flex-wrap justify-between gap-x-4 py-1.5">
                      <span className="wrap-anywhere min-w-0">{who}</span>
                      <span className="text-muted-foreground tabular-nums" suppressHydrationWarning>
                        {labels.hire(date(from), date(to))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Part>
            <Part title={labels.papers} id={`${uid}-papers`} heading={Heading}>
              {more.papers.length === 0 ? (
                <p className="text-muted-foreground text-sm">{labels.noPapers}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {more.papers.map(({ name, bytes, href }) => (
                    <li key={name}>
                      <FileItem name={name} bytes={bytes} href={href} size="sm" locale={locale} />
                    </li>
                  ))}
                </ul>
              )}
            </Part>
          </>
        )}
      </RecordPanelBody>
      {onSave && (
        <RecordPanelFooter className="print:hidden">
          {problem && (
            <InlineMessage tone="error" role="alert" className="w-full">
              {problem}
            </InlineMessage>
          )}
          {note && <p className="w-full text-muted-foreground text-sm">{note}</p>}
          {states[tool.state].actions.map(({ label, to }, at, all) => (
            <Button
              key={to}
              size="sm"
              variant={at === all.length - 1 ? "default" : "outline"}
              loading={going === to}
              disabled={going !== undefined && going !== to}
              onClick={async ({ detail }) => {
                // "Hand out" may stand here once "Take back" is done. A double click isn't meant for both.
                if (detail > 1) return;
                setProblem(undefined);
                setGoing(to);
                try {
                  await onSave(tool, { state: to });
                } catch (error) {
                  setProblem(error instanceof Error ? error.message : labels.notSaved);
                }
                setGoing(undefined);
              }}
            >
              {label}
            </Button>
          ))}
        </RecordPanelFooter>
      )}
    </>
  );
}

function Part({
  title,
  id,
  heading: Heading,
  children,
}: {
  title: string;
  id: string;
  heading: "h3";
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <Heading id={id} className="mb-2 font-medium text-sm">
        {title}
      </Heading>
      {children}
    </section>
  );
}
