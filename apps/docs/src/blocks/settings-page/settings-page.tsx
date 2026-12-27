"use client";

import { cn } from "cn";
import {
  Badge,
  Button,
  Callout,
  CalloutActions,
  CalloutContent,
  EmptyState,
  EmptyStateActions,
  EmptyStateTitle,
  Form,
  FormSection,
  FormSectionContent,
  FormSectionDescription,
  FormSectionHeader,
  FormSectionTitle,
  InlineMessage,
  SaveBar,
  type SaveBarProps,
  Skeleton,
  useScrollSpy,
} from "glowyx-ui";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { heard, type Refusal } from "./settings-page-answer";
import { DangerZone } from "./settings-page-danger";
import {
  changedBy as ourChangedBy,
  danger as ourDanger,
  labels as ourLabels,
  locale as ourLocale,
  sections as ourSections,
  values as ourValues,
  type SettingsSection,
  text,
  type Values,
} from "./settings-page-data";
import { useDraft } from "./settings-page-draft";
import { SettingField } from "./settings-page-field";
import { pretend, sampleNote } from "./settings-page-sample";

export interface SettingsPageProps
  extends Omit<ComponentPropsWithoutRef<"div">, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  sections?: readonly SettingsSection[];
  /** What is saved now. A new object is what somebody else has saved meanwhile. */
  values?: Values;
  /**
   * Saves what was changed, by name. The bar shows that it works until the promise that it returns is
   * settled. To say no, return `{ ok: false, message }`, or `{ ok: false, errors: { address: "…" } }` to
   * say it at the settings themselves, or reject the promise with an Error.
   */
  onSave?: (changes: Values) => unknown;
  changedBy?: { name: string; when: string } | null;
  /** Why whoever is signed in can change nothing here: "Only Sana can change these settings". */
  locked?: ReactNode;
  danger?: typeof ourDanger;
  /** Does what can't be taken back, after the question. It says no as `onSave` does. */
  onDelete?: () => unknown;
  status?: "ready" | "loading" | "error";
  onRetry?: () => unknown;
  /** The router of your app, so that links ask as well: Next.js's `useRouter()` fits as it is. */
  router?: SaveBarProps["router"];
  headingLevel?: 1 | 2;
  labels?: Partial<typeof ourLabels>;
  /** The language of the numbers and times. */
  locale?: string;
}

const noValues: Values = {};

/** Safari leaves a field that gets the focus where it is, or at the edge, whatever its scroll margin says. */
function clearTheRow({ target }: FocusEvent<HTMLElement>) {
  if (!target.matches(":focus-visible")) return;
  requestAnimationFrame(() => target.scrollIntoView?.({ block: "nearest" }));
}

/** Every setting on one page, with links to its sections and one bar that saves them all. */
export function SettingsPage({
  title = text.title,
  description = text.description,
  sections = ourSections,
  values: givenValues,
  onSave,
  changedBy = ourChangedBy,
  locked,
  danger = ourDanger,
  onDelete,
  status = "ready",
  onRetry,
  router,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  className,
  ...props
}: SettingsPageProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const isSample = !onSave;
  const draft = useDraft(
    givenValues ?? (status === "ready" ? ourValues : noValues),
    sections,
    changedBy,
  );
  /** Who had saved last when somebody saved here: until the page names another, it was they. */
  const [savedOver, setSavedOver] = useState<typeof changedBy>();
  const isOwnSave =
    savedOver !== undefined &&
    savedOver?.name === changedBy?.name &&
    savedOver?.when === changedBy?.when;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState(false);
  const { active } = useScrollSpy({ ids: sections.map(({ id }) => id) });
  const titleId = useId();

  const Title = `h${headingLevel}` as "h1";
  const Heading = `h${headingLevel + 1}` as "h2";
  const list = new Intl.ListFormat(locale);
  const settings = sections.flatMap((section) => section.settings);
  const changesIn = ({ settings }: SettingsSection) =>
    settings.filter(({ name }) => draft.changed.includes(name)).length;
  const touchedSections = sections.filter((section) => changesIn(section) > 0);

  async function save() {
    // As it is now: what is typed from here on stays a change.
    const sent = Object.fromEntries(draft.changed.map((name) => [name, draft.now[name] ?? null]));
    setErrors({});
    draft.start();
    try {
      await heard(() => (onSave ?? pretend)(sent));
    } catch (reason) {
      draft.stop();
      const { message, fields, isTooEarly } = reason as Refusal;
      const wrong = Object.keys(fields).length;
      setErrors(fields);
      throw new Error(
        message || (wrong > 0 ? labels.invalid(wrong) : isTooEarly ? labels.wait : labels.failed),
        { cause: reason },
      );
    }
    draft.keep(sent);
    if (!isSample) setSavedOver(changedBy);
  }

  return (
    <div {...props} className={cn("@container/settings w-full min-w-0 text-foreground", className)}>
      <div className="mx-auto max-w-6xl p-4 @2xl/settings:p-6">
        <header className="min-w-0">
          <Title
            id={titleId}
            className="wrap-break-word text-balance font-extrabold font-stretch-expanded text-[min(2.25rem,12cqi)] leading-[1.1] tracking-tight"
          >
            {title}
          </Title>
          {description && (
            <p className="mt-2 max-w-prose text-pretty text-muted-foreground">{description}</p>
          )}
          {(changedBy || isOwnSave) && status === "ready" && (
            <p className="mt-1 text-muted-foreground text-sm">
              {isOwnSave || !changedBy
                ? labels.lastSavedByYou
                : labels.lastSaved(changedBy.name, changedBy.when)}
            </p>
          )}
          {changedBy && status === "loading" && <Skeleton className="mt-1.5 h-4.5 w-48" />}
        </header>

        {status === "loading" ? (
          <Shapes sections={sections} heading={Heading} label={labels.loading} />
        ) : status === "error" ? (
          <EmptyState className="mt-8 rounded-xl border border-border">
            <EmptyStateTitle render={<Heading />}>{labels.notLoaded}</EmptyStateTitle>
            {onRetry && (
              <EmptyStateActions>
                <Button variant="outline" onClick={onRetry}>
                  {labels.retry}
                </Button>
              </EmptyStateActions>
            )}
          </EmptyState>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 @5xl/settings:grid-cols-[minmax(0,1fr)_11rem]">
            <Jumps
              sections={sections}
              active={active}
              hasChanges={(section) => changesIn(section) > 0}
              labels={labels}
            />
            <Form
              aria-labelledby={titleId}
              errors={errors}
              onFocus={clearTheRow}
              tabIndex={-1}
              // Whatever is jumped to or gets the focus stops below the row of links and above the bar.
              className="min-w-0 pt-6 focus-visible:outline-hidden [--settings-page-top:calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+4rem)] **:scroll-mt-(--settings-page-top) **:scroll-mb-32 @5xl/settings:col-start-1 @5xl/settings:row-start-1 @5xl/settings:[--settings-page-top:calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1.5rem)]"
            >
              {locked && (
                <InlineMessage tone="info" className="mb-6">
                  {locked}
                </InlineMessage>
              )}
              {/* It stays in the page, so that a screen reader says what comes into it. */}
              <div aria-live="polite">
                {draft.meanwhile.length > 0 && (
                  <Callout tone="info" className="mb-8">
                    <CalloutContent>
                      {labels.meanwhile(
                        draft.by,
                        list.format(
                          settings
                            .filter(({ name }) => draft.meanwhile.includes(name))
                            .map(({ label }) => label),
                        ),
                      )}
                    </CalloutContent>
                    {draft.clashes.length < draft.meanwhile.length && (
                      <CalloutActions>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={({ currentTarget }) => {
                            // It goes, and the focus with it would be nowhere.
                            currentTarget.closest("form")?.focus({ preventScroll: true });
                            draft.seen();
                          }}
                        >
                          {labels.gotIt}
                        </Button>
                      </CalloutActions>
                    )}
                  </Callout>
                )}
              </div>
              {sections.map((section, at) => {
                const { id, title, text, settings } = section;
                const count = changesIn(section);
                return (
                  <FormSection key={id} id={id} layout="aside">
                    <FormSectionHeader>
                      <FormSectionTitle render={<Heading />} className="text-lg">
                        {title}
                      </FormSectionTitle>
                      <FormSectionDescription>{text}</FormSectionDescription>
                      {count > 0 && (
                        <Badge variant="secondary" className="mt-1 self-start">
                          {labels.changesHere(count)}
                        </Badge>
                      )}
                    </FormSectionHeader>
                    <FormSectionContent>
                      {settings.map((setting) => (
                        <SettingField
                          key={setting.name}
                          setting={setting}
                          value={draft.now[setting.name] ?? null}
                          values={draft.now}
                          onChange={(value) => draft.set(setting.name, value)}
                          clash={
                            draft.clashes.includes(setting.name)
                              ? {
                                  by: draft.by,
                                  value: draft.saved[setting.name] ?? null,
                                  take: () => draft.take(setting.name),
                                }
                              : null
                          }
                          isLocked={Boolean(locked)}
                          labels={labels}
                          locale={locale}
                        />
                      ))}
                      {at === sections.length - 1 && danger && !locked && (
                        <DangerZone
                          danger={danger}
                          onDelete={async () => {
                            await heard(onDelete ?? pretend);
                            setTouched(true);
                          }}
                          labels={labels}
                        />
                      )}
                    </FormSectionContent>
                  </FormSection>
                );
              })}
              {isSample && touched && (
                <p className="mt-8 text-muted-foreground text-sm">{sampleNote}</p>
              )}
              {!locked && (
                <SaveBar
                  dirty={draft.changed.length}
                  onSave={save}
                  onDiscard={() => {
                    draft.discard();
                    setErrors({});
                  }}
                  router={router}
                  className="mt-8"
                  labels={{
                    ...labels,
                    saved: isSample ? sampleNote : labels.saved,
                    changes: (count) =>
                      labels.changes(
                        count ?? 0,
                        touchedSections.length <= 2
                          ? list.format(touchedSections.map(({ title }) => title))
                          : null,
                        touchedSections.length,
                      ),
                  }}
                />
              )}
            </Form>
          </div>
        )}
      </div>
    </div>
  );
}

interface JumpsProps {
  sections: readonly SettingsSection[];
  active: string | null;
  hasChanges: (section: SettingsSection) => boolean;
  labels: typeof ourLabels;
}

/** The links to the sections: a row that sticks and scrolls, and a list at the end where there is room. */
function Jumps({ sections, active, hasChanges, labels }: JumpsProps) {
  const row = useRef<HTMLUListElement>(null);

  // The row follows the reader. Only the row: scrollIntoView would move the page as well.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it looks for the link that `active` marks
  useEffect(() => {
    const box = row.current?.getBoundingClientRect();
    const link = row.current?.querySelector("[aria-current]")?.getBoundingClientRect();
    if (!box || !link || (link.left >= box.left && link.right <= box.right)) return;
    const by = link.left - box.left - (box.width - link.width) / 2;
    row.current?.scrollBy({ left: by, behavior: "instant" });
  }, [active]);

  return (
    <nav
      aria-label={labels.onThisPage}
      className={cn(
        "sticky top-(--glowyx-sticky-top,var(--glowyx-inset-top,0px)) z-10 mt-4 min-w-0 border-border border-b bg-background print:hidden",
        "@5xl/settings:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] @5xl/settings:col-start-2 @5xl/settings:row-start-1 @5xl/settings:mt-6 @5xl/settings:self-start @5xl/settings:border-0",
      )}
    >
      <p
        aria-hidden="true"
        className="mb-2 hidden px-3 font-medium text-muted-foreground text-sm @5xl/settings:block"
      >
        {labels.onThisPage}
      </p>
      <ul
        ref={row}
        // Safari takes a list without bullets for none.
        // biome-ignore lint/a11y/noRedundantRoles: see above
        role="list"
        className="flex list-none gap-1 overflow-x-auto [scrollbar-width:none] @5xl/settings:flex-col @5xl/settings:gap-0 @5xl/settings:overflow-visible"
      >
        {sections.map((section) => (
          <li key={section.id} className="shrink-0">
            <a
              href={`#${section.id}`}
              aria-current={active === section.id ? "true" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-2 border-transparent border-b-2 px-3 text-muted-foreground text-sm transition-colors hover:text-foreground motion-reduce:transition-none",
                "focus-visible:rounded-md focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
                "aria-[current]:border-primary aria-[current]:font-medium aria-[current]:text-foreground forced-colors:aria-[current]:border-[Highlight]",
                "@5xl/settings:min-h-8 @5xl/settings:border-s-2 @5xl/settings:border-b-0 @5xl/settings:border-border",
              )}
            >
              <span className="min-w-0">{section.title}</span>
              {hasChanges(section) && (
                <>
                  {" "}
                  <span className="sr-only">({labels.changed})</span>
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-primary forced-colors:bg-[Highlight]"
                  />
                </>
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The sections with their words, and a shape for each setting, so that little moves when the values come. */
function Shapes({
  sections,
  heading: Heading,
  label,
}: {
  sections: readonly SettingsSection[];
  heading: "h2";
  label: string;
}) {
  return (
    <div className="flex flex-col gap-6 pt-6 @5xl/settings:pe-56">
      <p role="status" className="sr-only">
        {label}
      </p>
      {sections.map(({ id, title, text, settings }) => (
        <FormSection key={id} layout="aside">
          <FormSectionHeader>
            <FormSectionTitle render={<Heading />} className="text-lg">
              {title}
            </FormSectionTitle>
            <FormSectionDescription>{text}</FormSectionDescription>
          </FormSectionHeader>
          <FormSectionContent>
            {settings.map(({ name, kind, description }) => (
              <div key={name} aria-hidden="true" className="flex flex-col gap-2">
                <Skeleton className={cn("w-1/4", kind === "switch" ? "h-6" : "h-4")} />
                {kind !== "switch" && (
                  <Skeleton className={kind === "area" ? "h-20 w-full" : "h-10 w-full"} />
                )}
                {description && <Skeleton className="h-4 w-1/2" />}
              </div>
            ))}
          </FormSectionContent>
        </FormSection>
      ))}
    </div>
  );
}
