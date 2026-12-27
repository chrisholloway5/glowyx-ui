import {
  Button,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  formatDate,
  formatMoney,
  InlineMessage,
  Input,
  useStableCallback,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Fact, Facts, factGroups, labels as ourLabels } from "./record-page-data";
import { Panel } from "./record-page-panel";

export interface Writing {
  locale: string;
  currency: string;
}

/** A fact as people read it, without its unit, or undefined when nobody knows it. */
export function readable(
  { kind }: Fact,
  value: string | number | null,
  { locale, currency }: Writing,
): string | undefined {
  if (value === null || value === "") return undefined;
  if (kind === "day") return formatDate(String(value), { locale }) || String(value);
  if (kind === "money") return formatMoney(Number(value), { currency, locale });
  if (kind === "number") return new Intl.NumberFormat(locale).format(Number(value));
  return String(value);
}

/** What it is called where its unit doesn't stand behind it. */
export const factName = ({ label, unit }: Fact) => (unit ? `${label} (${unit})` : label);

const isNumber = ({ kind }: Fact) => kind === "number" || kind === "money";

/** What stands in the field when it opens. */
const textOf = (value: string | number | null) => String(value ?? "");

/** What somebody has written, as your server gets it: null for nothing, undefined for no such number. */
export function written(
  fact: Fact,
  text: string,
  locale?: string,
): string | number | null | undefined {
  const plain = text.trim();
  if (!isNumber(fact)) return plain || (fact.kind === "day" ? null : "");
  if (!plain) return null;
  // Where "12,000" is twelve thousand, it must not be saved as twelve.
  const parts = new Intl.NumberFormat(locale).formatToParts(1_234_567);
  if (plain.at(-4) === parts.find(({ type }) => type === "group")?.value) return undefined;
  return /^\d+([.,]\d+)?$/.test(plain) ? Number(plain.replace(",", ".")) : undefined;
}

export interface FactGroupProps extends Writing {
  group: (typeof factGroups)[number];
  facts: Facts;
  labels: typeof ourLabels;
  headingLevel: 2 | 3 | 4;
  /**
   * Saves what was changed. Answers with the facts as they are when somebody else was faster, and nothing is saved
   * then. Rejects with an error whose message says what is wrong. Left out, it can only be read.
   */
  onSave: ((change: Partial<Facts>) => Promise<Facts | null>) | undefined;
  /** Whether there is something in it that isn't saved. */
  onWriting: (group: string, isWriting: boolean) => void;
  /** Gets what was written and not saved when the group goes, such as with a record that somebody else deletes. */
  onLost: (left: readonly Written[]) => void;
}

/** What somebody has written into a field, with the name of that. */
export interface Written {
  id: string;
  label: string;
  text: string;
}

/** Some facts that belong together. They are changed where they stand, and saved by themselves. */
export function FactGroup({
  group,
  facts,
  labels,
  headingLevel,
  onSave,
  onWriting,
  onLost,
  locale,
  currency,
}: FactGroupProps) {
  const { id, title } = group;
  /** What stood there when somebody began to change it, and what is in the fields. */
  const [form, setForm] = useState<{ before: Facts; texts: Record<string, string> }>();
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string>();
  /** What stood there when somebody was told that another person has changed it too. */
  const [told, setTold] = useState<Facts>();
  const [isSaved, setIsSaved] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLInputElement>(null);

  const isOpen = form !== undefined && onSave !== undefined;
  const changes = form
    ? group.facts.flatMap((fact) => {
        const text = form.texts[fact.id] ?? "";
        const before = form.before[fact.id];
        const value = written(fact, text, locale);
        // By the text, too: what nobody has touched isn't changed, however your server writes it.
        return value === before || text === textOf(before) ? [] : [[fact.id, value] as const];
      })
    : [];
  const isWriting = isOpen && changes.length > 0;
  const tell = useStableCallback(onWriting);
  useEffect(() => {
    if (!isWriting) return;
    tell(id, true);
    return () => tell(id, false);
  }, [id, isWriting, tell]);

  const left = useRef<readonly Written[]>([]);
  useEffect(() => {
    left.current = changes.map(([id]) => {
      const fact = group.facts.find((one) => one.id === id) as Fact;
      return { id, label: factName(fact), text: form?.texts[id] ?? "" };
    });
  });
  const lose = useStableCallback(onLost);
  useEffect(
    () => () => {
      if (left.current.length > 0) lose(left.current);
    },
    [lose],
  );

  // The focus goes along: into the first field, and back to the button.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen === wasOpen.current) return;
    wasOpen.current = isOpen;
    if (isOpen) first.current?.focus();
    else button.current?.focus();
  }, [isOpen]);

  function close() {
    setForm(undefined);
    setProblem(undefined);
    setTold(undefined);
  }
  async function save() {
    if (!onSave || isSaving) return;
    if (changes.length === 0) return close();
    setProblem(undefined);
    // It may have come while the form was open. Nobody writes over it without having been told.
    const isNews = changes.some(
      ([id, value]) => ![value, form?.before[id], told?.[id]].includes(facts[id]),
    );
    if (isNews) return setTold(facts);
    setIsSaving(true);
    const sent = Object.fromEntries(changes);
    try {
      const theirs = await onSave(sent);
      if (theirs) setTold(theirs);
      else {
        // What somebody has written on the way isn't saved: it stays open with that.
        setForm((last) =>
          last && group.facts.some(({ id }) => last.texts[id] !== form?.texts[id])
            ? { ...last, before: { ...last.before, ...sent } }
            : undefined,
        );
        setTold(undefined);
        setIsSaved(true);
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : labels.notSaved);
    }
    setIsSaving(false);
  }

  if (!isOpen) {
    return (
      <Panel
        title={title}
        headingLevel={headingLevel}
        action={
          onSave && (
            <>
              <span role="status" className="text-muted-foreground text-sm">
                {isSaved ? labels.saved : ""}
              </span>
              <Button
                ref={button}
                size="sm"
                variant="ghost"
                aria-label={labels.changeGroup(title)}
                onClick={() => {
                  setIsSaved(false);
                  setForm({
                    before: facts,
                    texts: Object.fromEntries(
                      group.facts.map((fact) => [fact.id, textOf(facts[fact.id])]),
                    ),
                  });
                }}
              >
                {labels.change}
              </Button>
            </>
          )
        }
      >
        <DescriptionList layout="between" size="sm">
          {group.facts.map((fact) => (
            <DescriptionItem key={fact.id}>
              <DescriptionTerm>{fact.label}</DescriptionTerm>
              <DescriptionValue>
                <Value fact={fact} value={facts[fact.id]} nothing={labels.nothing}>
                  {readable(fact, facts[fact.id], { locale, currency })}
                </Value>
              </DescriptionValue>
            </DescriptionItem>
          ))}
        </DescriptionList>
      </Panel>
    );
  }

  return (
    <Panel title={title} headingLevel={headingLevel}>
      <Form className="flex flex-col gap-4" onFormSubmit={() => void save()}>
        <div role="status" className="-mb-4 not-empty:mb-0">
          {(problem ?? (told && labels.taken)) && (
            <InlineMessage tone="error">{problem ?? labels.taken}</InlineMessage>
          )}
        </div>
        {group.facts.map((fact, at) => {
          const theirs = facts[fact.id];
          return (
            <Field
              key={fact.id}
              name={fact.id}
              validate={(text) => {
                if (fact.isNeeded && !String(text ?? "").trim()) return labels.needed;
                const isSame = text === textOf(form.before[fact.id]);
                const isWrong = !isSame && written(fact, String(text ?? ""), locale) === undefined;
                return isWrong ? labels.needNumber : null;
              }}
            >
              <FieldLabel>{factName(fact)}</FieldLabel>
              <Input
                ref={at === 0 ? first : undefined}
                size="sm"
                type={fact.kind === "day" ? "date" : fact.kind === "phone" ? "tel" : "text"}
                inputMode={isNumber(fact) ? "decimal" : undefined}
                autoComplete="off"
                aria-required={fact.isNeeded}
                value={form.texts[fact.id] ?? ""}
                onChange={({ target: { value } }) =>
                  setForm((last) => last && { ...last, texts: { ...last.texts, [fact.id]: value } })
                }
              />
              {theirs !== form.before[fact.id] && (
                <FieldDescription suppressHydrationWarning>
                  {labels.takenNow(readable(fact, theirs, { locale, currency }) ?? labels.nothing)}
                </FieldDescription>
              )}
              <FieldError />
            </Field>
          );
        })}
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="outline" disabled={isSaving} onClick={close}>
            {labels.cancel}
          </Button>
          <Button size="sm" type="submit" loading={isSaving}>
            {labels.save}
          </Button>
        </div>
      </Form>
    </Panel>
  );
}

function Value({
  fact,
  value,
  nothing,
  children,
}: {
  fact: Fact;
  value: string | number | null;
  nothing: string;
  children: ReactNode;
}) {
  if (children === undefined)
    return (
      <>
        <span aria-hidden="true">–</span>
        <span className="sr-only">{nothing}</span>
      </>
    );
  if (fact.kind === "phone")
    return (
      <a
        href={`tel:${String(value).replace(/[^\d+]/g, "")}`}
        dir="ltr"
        className="rounded-sm underline underline-offset-4 hover:no-underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
      >
        {children}
      </a>
    );
  if (fact.unit)
    return (
      // They stay in this order on a page that is read from the right.
      <bdi suppressHydrationWarning>
        {children} {fact.unit}
      </bdi>
    );
  return <span suppressHydrationWarning>{children}</span>;
}
