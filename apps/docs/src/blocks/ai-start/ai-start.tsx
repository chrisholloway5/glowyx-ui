"use client";

import { cn } from "cn";
import {
  ChatNotice,
  ChatNoticeCountdown,
  ChatNoticeDescription,
  ChatNoticeTitle,
  type ChatStatus,
  DateSettingsProvider,
  Link,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  RelativeTime,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useKeyboardInset,
} from "glowyx-ui";
import { ArrowUpLeftIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  type Kind,
  type Labels,
  all as ourAll,
  kinds as ourKinds,
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  recents as ourRecents,
  sample as ourSample,
  text as ourText,
  timeZone as ourTimeZone,
  type Recent,
} from "./ai-start-data";
import { SampleTalk, useSampleDays, useSampleTalk } from "./ai-start-talk";

/** Why nobody can ask right now. */
export interface Trouble {
  kind: "error" | "limit";
  title: string;
  text?: ReactNode;
  /** When one can ask again, as a time stamp. It counts down to it, and then lets questions through. */
  until?: number;
}

export interface AiStartProps extends Omit<ComponentProps<"div">, "title"> {
  title?: string;
  description?: string;
  /** Stays below the box: that a model writes here, and can be wrong. */
  notice?: string;
  kinds?: readonly Kind[];
  /** Whether the sentences are on their way. */
  loading?: boolean;
  recents?: readonly Recent[];
  all?: { label: string; href: string } | null;
  /**
   * Takes the question, as to open a conversation with it. Give `false`, or a promise of it, for one that
   * couldn't be sent: the words come back. Without it the sample answers, and says that it is one.
   */
  onAsk?: (question: string) => unknown;
  /** Your conversation, once there is one. It takes the place of the greeting, and the box goes to the foot. */
  children?: ReactNode;
  /** What your assistant is doing. While it answers, Ask becomes Stop. */
  status?: ChatStatus;
  onStop?: () => void;
  /** Such as that no model is connected. One can write meanwhile, and nothing is sent. */
  trouble?: Trouble | null;
  /** What stands in the box beside the button: a ModelPicker, a PromptInputAttach. */
  tools?: ReactNode;
  sample?: string;
  /** The level of the greeting. */
  headingLevel?: 1 | 2;
  labels?: Partial<Labels>;
  locale?: string;
  timeZone?: string;
  /** The time on the server, for how long ago something was. The reader's own clock counts after that. */
  now?: string | number;
}

const blanks = /(\[[^\][\n]+\])/;
const nameOf = (blank: string) => blank.slice(1, -1);
/** The first blank of a sentence that still stands in a text. */
const openIn = (text: string, sentence: string) =>
  sentence.split(blanks).find((part, at) => at % 2 === 1 && text.includes(part));

/** A greeting, a box, and beginnings of sentences that one only has to finish. */
export function AiStart({
  title = ourText.title,
  description = ourText.description,
  notice = ourText.notice,
  kinds = ourKinds,
  loading = false,
  recents = ourRecents,
  all = ourAll,
  onAsk,
  children,
  status: givenStatus,
  onStop,
  trouble = null,
  tools,
  sample = ourSample,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  now = recents === ourRecents ? ourNow : undefined,
  className,
  ...props
}: AiStartProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [question, setQuestion] = useState("");
  /** The sentence that stands in the box, with its blanks. */
  const [chosen, setChosen] = useState("");
  /** Which text was held back once for a blank. */
  const [warned, setWarned] = useState<string | null>(null);
  const [passed, setPassed] = useState<number | null>(null);
  /** Whether the last question came back. */
  const [isBack, setBack] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const { ref: keyboard } = useKeyboardInset();
  const titleId = useId();
  const talk = useSampleTalk(sample);
  const days = useSampleDays(ourRecents.map(({ date }) => date));

  const conversation =
    children ??
    (talk.turns.length > 0 && (
      <SampleTalk
        turns={talk.turns}
        status={talk.status}
        level={headingLevel === 1 ? 2 : 3}
        labels={labels}
      />
    ));
  const isHeld = trouble !== null && (trouble.until === undefined || trouble.until !== passed);
  const Title = `h${headingLevel}` as "h1";
  const Heading = `h${headingLevel + 1}` as "h2";

  /** Puts a sentence into the box and marks its first blank, so that one only has to write. */
  function begin(sentence: string) {
    // What somebody has written stays. Only a sentence that nobody has touched gives way.
    const own = question === chosen ? "" : question.trimEnd();
    const text = own ? `${own}\n\n${sentence}` : sentence;
    flushSync(() => {
      setQuestion(text);
      setChosen(sentence);
      setWarned(null);
    });
    field.current?.focus();
    mark(text, sentence);
  }

  function mark(text: string, sentence: string) {
    const open = openIn(text, sentence);
    const at = open ? text.indexOf(open) : text.length;
    field.current?.setSelectionRange(at, at + (open?.length ?? 0));
  }

  function ask(text: string): unknown {
    if (isHeld) return false;
    if (openIn(text, chosen) && warned !== text) {
      setWarned(text);
      mark(question, chosen);
      return false;
    }
    setWarned(null);
    setChosen("");
    if (!onAsk) {
      talk.ask(text);
      setQuestion("");
      return;
    }
    const sent = onAsk(text);
    setBack(sent === false);
    if (sent === false) return false;
    setQuestion("");
    if (sent instanceof Promise) {
      const comeBack = () => {
        setBack(true);
        setQuestion((typed) => typed || text);
      };
      sent.then((answer: unknown) => {
        if (answer === false) comeBack();
      }, comeBack);
    }
  }

  const stillOpen = openIn(question, chosen);
  const isWarning = warned !== null && warned === question.trimEnd() && stillOpen;

  return (
    <DateSettingsProvider locale={locale} timeZone={timeZone} now={now}>
      <div
        className={cn("h-dvh min-h-80 min-w-0 bg-background text-foreground", className)}
        {...props}
      >
        <div
          ref={keyboard}
          // What a phone's keyboard leaves of it, so that the box stays in sight.
          className="@container/start flex h-[calc(100%-var(--glowyx-keyboard-inset,0px))] flex-col overflow-y-auto overscroll-contain"
        >
          {conversation || (
            <div key="greeting" className="mx-auto w-full max-w-[46rem] px-4 pt-[min(16dvh,8rem)]">
              <Title
                id={titleId}
                className="wrap-anywhere m-0 text-balance font-semibold text-3xl tracking-tight @2xl/start:text-4xl"
              >
                {title}
              </Title>
              {description && (
                <p className="wrap-anywhere mt-2 mb-0 text-pretty text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
          )}

          {/* The same element before and after the first question, so that the focus and what is typed stay. */}
          <div
            key="box"
            className={cn(
              "mx-auto w-full max-w-[46rem] shrink-0 px-4",
              conversation ? "pb-3" : "pt-6",
            )}
          >
            {trouble && isHeld && (
              <ChatNotice kind={trouble.kind} variant="bar" labels={labels}>
                <ChatNoticeTitle>{trouble.title}</ChatNoticeTitle>
                <ChatNoticeDescription>
                  {trouble.text} {labels.notNow}
                  {trouble.until !== undefined && (
                    <>
                      {" "}
                      <ChatNoticeCountdown
                        until={trouble.until}
                        onEnd={() => setPassed(trouble.until ?? null)}
                      />
                    </>
                  )}
                </ChatNoticeDescription>
              </ChatNotice>
            )}
            <PromptInput
              label={labels.box}
              size={conversation ? "md" : "lg"}
              value={question}
              onValueChange={(next) => {
                setQuestion(next);
                if (!next) setChosen("");
              }}
              status={givenStatus ?? talk.status}
              onStop={onStop ?? talk.stop}
              onSubmit={({ text }) => ask(text)}
            >
              <PromptInputTextarea
                ref={field}
                label={labels.box}
                placeholder={labels.placeholder}
                submitHint={labels.keys}
                minRows={conversation ? 1 : 2}
              />
              <PromptInputToolbar>
                {tools}
                <PromptInputSubmit sendLabel={labels.send} stopLabel={labels.stop} />
              </PromptInputToolbar>
            </PromptInput>
            <p role="status" className="wrap-anywhere m-0 px-3 text-sm not-empty:pt-2">
              {isWarning ? labels.stillOpen(nameOf(stillOpen)) : isBack ? labels.notSent : ""}
            </p>
            <p className="wrap-anywhere m-0 px-3 pt-2 text-muted-foreground text-xs/5">{notice}</p>
          </div>

          {!conversation && (loading || kinds.length > 0 || recents.length > 0) && (
            <div
              key="ideas"
              className="mx-auto flex w-full max-w-[46rem] flex-col gap-10 px-4 pt-6 pb-12"
            >
              {loading ? (
                <Waiting label={labels.loading} />
              ) : (
                kinds.length > 0 && <Kinds kinds={kinds} onChoose={begin} labels={labels} />
              )}
              {recents.length > 0 && (
                <Recents
                  recents={recents}
                  // Those of the sample come along with the calendar.
                  later={recents === ourRecents ? days : 0}
                  all={all}
                  Heading={Heading}
                  labels={labels}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </DateSettingsProvider>
  );
}

interface KindsProps {
  kinds: readonly Kind[];
  onChoose: (sentence: string) => void;
  labels: Labels;
}

/** Kinds of work as tabs, each with its sentences. */
function Kinds({ kinds, onChoose, labels }: KindsProps) {
  return (
    <Tabs defaultValue={kinds[0]?.id} className="min-w-0">
      {kinds.length > 1 && (
        <TabsList variant="line" aria-label={labels.kinds}>
          {kinds.map(({ id, label, icon }) => (
            <TabsTrigger key={id} value={id} className="[&>svg]:size-4">
              {icon}
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      )}
      {kinds.map(({ id, sentences }) => (
        // A row of buttons can be reached by itself, so the panel needs no stop of its own.
        <TabsContent key={id} value={id} tabIndex={-1}>
          <ul className="m-0 list-none divide-y divide-border p-0">
            {sentences.map((sentence) => (
              <li key={sentence}>
                <button
                  type="button"
                  onClick={() => onChoose(sentence)}
                  className="group flex w-full min-w-0 cursor-(--glowyx-cursor-action,pointer) items-baseline gap-3 rounded-md border-0 bg-transparent px-1 py-3.5 text-start text-base/7 text-foreground hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                >
                  <span className="wrap-anywhere min-w-0 flex-1">
                    <Sentence labels={labels}>{sentence}</Sentence>
                  </span>
                  <ArrowUpLeftIcon
                    aria-hidden="true"
                    className="size-4 shrink-0 self-center text-muted-foreground rtl:-scale-x-100"
                  />
                </button>
              </li>
            ))}
          </ul>
        </TabsContent>
      ))}
    </Tabs>
  );
}

/** A sentence with its blanks drawn as such. */
function Sentence({ children, labels }: { children: string; labels: Labels }) {
  return Object.entries(children.split(blanks)).map(([key, part]) =>
    Number(key) % 2 === 0 ? (
      part
    ) : (
      <span
        key={key}
        className="mx-0.5 border-muted-foreground border-b-2 border-dotted px-1.5 text-muted-foreground italic"
      >
        <span className="sr-only">{labels.blank} </span>
        {nameOf(part)}
      </span>
    ),
  );
}

interface RecentsProps extends Pick<AiStartProps, "all"> {
  recents: readonly Recent[];
  later: number;
  Heading: "h2";
  labels: Labels;
}

/** The last conversations, for who comes to go on with one. */
function Recents({ recents, later, all, Heading, labels }: RecentsProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
        <Heading id={headingId} className="m-0 font-medium text-sm">
          {labels.recents}
        </Heading>
        {all && (
          <Link href={all.href} variant="quiet" standalone className="text-sm">
            {all.label}
          </Link>
        )}
      </div>
      <ul className="m-0 mt-1 list-none p-0">
        {recents.map(({ title, href, date }) => (
          <li key={href}>
            <a
              href={href}
              className="flex min-w-0 items-baseline gap-4 rounded-md px-1 py-2.5 text-foreground text-sm no-underline hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              <span className="wrap-anywhere min-w-0 flex-1">{title}</span>
              <RelativeTime
                value={later ? new Date(date).getTime() + later : date}
                className="shrink-0 text-muted-foreground text-xs"
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Waiting({ label }: { label: string }) {
  return (
    <div>
      <p role="status" className="sr-only">
        {label}
      </p>
      <Skeleton className="h-10 w-72 max-w-full" />
      {["w-4/5", "w-3/5", "w-3/4"].map((width) => (
        <div key={width} className="flex h-14 items-center">
          <Skeleton className={cn("h-4", width)} />
        </div>
      ))}
    </div>
  );
}
