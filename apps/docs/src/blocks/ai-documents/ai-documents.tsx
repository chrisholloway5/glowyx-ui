"use client";

import { cn } from "cn";
import {
  Button,
  Conversation,
  ConversationContent,
  ConversationJump,
  checkFiles,
  DateSettingsProvider,
  formatBytes,
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailList,
  PromptInput,
  PromptInputAttach,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptSuggestion,
  PromptSuggestions,
  SkipLink,
  type UsePromptInputReturn,
  useKeyboardInset,
  usePromptInput,
} from "glowyx-ui";
import { FilePlusIcon } from "lucide-react";
import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import {
  type Labels,
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  sample as ourSample,
  starters as ourStarters,
  text as ourText,
  timeZone as ourTimeZone,
  uploads as ourUploads,
} from "./ai-documents-data";
import { Files } from "./ai-documents-files";
import { type Place, Reader, type ReaderProps } from "./ai-documents-reader";
import { type Sample, useSampleDesk } from "./ai-documents-sample";
import { Talk } from "./ai-documents-talk";
import type { Desk } from "./ai-documents-types";

export interface AiDocumentsProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Your files and your assistant: what is there, and what the page asks of them. Without it the sample answers. */
  desk?: Desk;
  /** The files and answers of the sample. */
  sample?: Sample;
  title?: string;
  /** Your logo or name, over the files. Default: the title. */
  brand?: ReactNode;
  greeting?: string;
  description?: string;
  /** Stays below the box: that a model writes here, and can be wrong. */
  notice?: string;
  starters?: readonly string[];
  /** What may be added: endings and types, the most bytes of one, and how many there may be in all. */
  uploads?: { accept: string; maxSize: number; maxFiles: number };
  /** The browser keeps unsent words under this name until the tab is closed. Give each set of files its own. */
  draftKey?: string;
  /** Draws a page in another way, as a PDF looks. Without it the page's text is shown. */
  renderPage?: ReaderProps["renderPage"];
  /** The level of the page's heading. */
  headingLevel?: 1 | 2;
  labels?: Partial<Labels>;
  locale?: string;
  timeZone?: string;
  /** The time on the server. The reader's own clock counts after that. */
  now?: string | number;
}

/** Questions about one's own files, and beside each answer the words in a file that it stands on. */
export function AiDocuments({ desk, sample = ourSample, now, ...props }: AiDocumentsProps) {
  return desk ? (
    <Page {...props} desk={desk} now={now} />
  ) : (
    <WithSample {...props} sample={sample} now={now ?? ourNow} />
  );
}

function WithSample({ sample, ...props }: Omit<PageProps, "desk"> & { sample: Sample }) {
  return <Page {...props} desk={useSampleDesk(sample)} />;
}

type PageProps = Omit<AiDocumentsProps, "desk" | "sample" | "now"> & {
  desk: Desk;
  now: string | number | undefined;
};

function Page({
  desk,
  title = ourText.title,
  brand,
  greeting = ourText.greeting,
  description = ourText.description,
  notice = ourText.notice,
  starters = ourStarters,
  uploads = ourUploads,
  draftKey = "ai-documents",
  renderPage,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  now,
  className,
  ...props
}: PageProps) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const { files, turns, status, addFiles } = desk;
  const [isTalk, setTalk] = useState(true);
  /** Those that aren't asked, so that a new file is asked from the start. */
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const [place, setPlace] = useState<Place | null>(null);
  const [trouble, setTrouble] = useState("");
  const [known] = useState<ReadonlySet<string>>(() => new Set(turns.map(({ id }) => id)));
  /** What was pressed to open a file. The focus goes back there. */
  const origin = useRef<Element | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const box = useRef<UsePromptInputReturn>(null);
  const boxId = useId();
  const { ref: keyboard } = useKeyboardInset();

  const isBusy = status === "submitted" || status === "streaming";
  const ready = files.filter((file) => file.status === "ready");
  const ticked = ready.filter(({ id }) => !left.has(id)).map(({ id }) => id);
  const file = ready.find(({ id }) => id === place?.file);
  const Title = `h${headingLevel}` as "h1";
  const Heading = `h${headingLevel + 1}` as "h2";
  const Greeting = `h${headingLevel + 2}` as "h3";

  // A file that is taken out or read again takes its page with it, which doesn't come back by itself.
  if (place && !file) setPlace(null);

  const isOpen = file !== undefined;
  const before = useRef({ isOpen, isBusy });
  useEffect(() => {
    const { current: was } = before;
    before.current = { isOpen, isBusy };
    const { activeElement } = document;
    if (activeElement && activeElement !== document.body) return;
    // The file went away with the focus in it. No keyboard of a phone opens for a heading.
    if (was.isOpen && !isOpen) heading.current?.focus({ preventScroll: true });
    // So did the button for another answer. Now the next question can be written.
    else if (isBusy && !was.isBusy && matchMedia("(any-pointer: fine)").matches)
      box.current?.focus();
  }, [isOpen, isBusy]);

  function open(next: Place, from: Element) {
    // From one passage to the next, the way back leads to where the file was opened.
    if (!file) origin.current = from;
    setPlace(next);
    setTalk(true);
  }
  function close() {
    const { current: from } = origin;
    flushSync(() => setPlace(null));
    if (from instanceof HTMLElement && from.isConnected && from.checkVisibility?.() !== false)
      from.focus();
    else heading.current?.focus();
  }

  function take(chosen: readonly File[], rejected: readonly File[]) {
    if (!addFiles) {
      setTrouble(labels.noUploads);
      return;
    }
    const { accepted, refused } = checkFiles(chosen, {
      ...uploads,
      maxFiles: Math.max(0, uploads.maxFiles - files.length),
    });
    // One with the same name and size is there already.
    const isDouble = ({ name, size }: File) =>
      files.some((one) => one.name === name && one.size === size);
    const most = (problem: string) =>
      problem === "too-many" ? String(uploads.maxFiles) : formatBytes(uploads.maxSize, { locale });
    setTrouble(
      [
        ...rejected.map(({ name }) => labels.refused(name, "type", "")),
        ...refused.map((one) => labels.refused(one.file.name, one.problem, most(one.problem))),
        ...accepted.filter(isDouble).map(({ name }) => labels.refused(name, "duplicate", "")),
      ].join(" "),
    );
    const added = accepted.filter((one) => !isDouble(one));
    if (added.length > 0) addFiles(added);
  }

  function ask(question: string): unknown {
    if (ticked.length === 0) {
      setTrouble(ready.length > 0 ? labels.noneTicked : labels.noneReady);
      return false;
    }
    setTrouble("");
    const end = (answer: unknown) => {
      if (answer === false) setTrouble(labels.notSent);
      return answer;
    };
    const sent = desk.ask(question, ticked);
    // An error is one more way to say that it wasn't sent.
    return sent instanceof Promise ? sent.then(end, () => end(false)) : end(sent);
  }

  return (
    <DateSettingsProvider locale={locale} timeZone={timeZone} now={now}>
      <div
        className={cn("h-dvh min-h-80 min-w-0 bg-background text-foreground", className)}
        {...props}
      >
        <div
          ref={keyboard}
          // What a phone's keyboard leaves of it, so that the box stays in sight.
          className="relative isolate flex h-[calc(100%-var(--glowyx-keyboard-inset,0px))] flex-col overflow-hidden"
        >
          <SkipLink href={`#${boxId}`} className="absolute">
            {labels.skip}
          </SkipLink>
          {/* Also there where a narrow page shows the conversation alone. */}
          <Title className="sr-only">{title}</Title>
          <ListDetail
            open={isTalk}
            onOpenChange={setTalk}
            listWidth="18rem"
            className="min-h-0 flex-1"
          >
            <ListDetailList
              label={labels.files}
              className="scroll-pt-14 bg-(--desk-side) [--desk-side:color-mix(in_oklab,var(--muted)_45%,var(--background))]"
            >
              <Files
                {...desk}
                brand={brand ?? <span aria-hidden="true">{title}</span>}
                ticked={ticked}
                onTick={(ids, isTicked) => {
                  const next = new Set(left);
                  for (const id of ids) {
                    if (isTicked) next.delete(id);
                    else next.add(id);
                  }
                  setLeft(next);
                  setTrouble("");
                }}
                open={file?.id}
                onOpen={(id, from) => open({ file: id, page: 1 }, from)}
                onAdd={addFiles && (() => box.current?.openFiles())}
                level={headingLevel === 1 ? 2 : 3}
                locale={locale}
                labels={labels}
              />
            </ListDetailList>
            <ListDetailContent label={labels.talk} className="@container/pane">
              <div
                data-reading={file ? "" : undefined}
                className="group/pane grid h-full min-h-72 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] @min-[56rem]/pane:data-reading:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]"
              >
                {/* It keeps its place and how far it is scrolled while a file covers it. */}
                <div className="col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col @max-[56rem]/pane:group-data-reading/pane:invisible">
                  <Conversation
                    status={status}
                    label={labels.talk}
                    follow="turn"
                    labels={labels.news}
                    className="min-h-0 flex-1"
                  >
                    <div className="flex min-w-0 items-center gap-1 border-border border-b px-2 py-1.5">
                      <ListDetailBack label={labels.files} />
                      <Heading
                        ref={heading}
                        tabIndex={-1}
                        className="wrap-anywhere m-0 flex min-h-10 min-w-0 flex-1 flex-wrap items-center gap-x-2 rounded-sm px-2 font-medium text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                      >
                        {labels.talk}{" "}
                        {ready.length > 0 && (
                          <span className="font-normal text-muted-foreground">
                            {labels.asksIn(ticked.length, ready.length)}
                          </span>
                        )}
                      </Heading>
                    </div>
                    <ConversationContent className="[--glowyx-conversation-width:44rem]">
                      {turns.length === 0 ? (
                        <div className="flex w-full flex-col gap-5">
                          <div>
                            <Greeting className="wrap-anywhere m-0 text-balance font-semibold text-2xl tracking-tight">
                              {greeting}
                            </Greeting>
                            {description && (
                              <p className="wrap-anywhere mt-2 mb-0 text-muted-foreground">
                                {description}
                              </p>
                            )}
                          </div>
                          {files.length === 0 &&
                            (addFiles ? (
                              <Button
                                className="self-start"
                                onClick={() => box.current?.openFiles()}
                              >
                                <FilePlusIcon aria-hidden="true" />
                                {labels.add}
                              </Button>
                            ) : (
                              <p className="wrap-anywhere m-0">{labels.noFilesHere}</p>
                            ))}
                          {starters.length > 0 && ready.length > 0 && (
                            <PromptSuggestions
                              layout="stack"
                              label={greeting}
                              onSuggestionClick={(starter) => {
                                box.current?.setText(starter);
                                box.current?.focus();
                              }}
                            >
                              {starters.map((starter) => (
                                <PromptSuggestion key={starter} value={starter} />
                              ))}
                            </PromptSuggestions>
                          )}
                        </div>
                      ) : (
                        <Talk
                          {...desk}
                          ticked={ticked}
                          isBusy={isBusy}
                          known={known}
                          open={file && place ? place : undefined}
                          onOpen={({ passage, page, doubt }, { id, createdAt }, from) =>
                            open(
                              {
                                file: passage.file,
                                page,
                                found: page,
                                passage,
                                doubt,
                                answer: id,
                                since: createdAt,
                              },
                              from,
                            )
                          }
                          level={headingLevel === 1 ? 3 : 4}
                          labels={labels}
                        />
                      )}
                    </ConversationContent>
                    <ConversationJump labels={{ jump: labels.jump }} />
                  </Conversation>
                  <div className="mx-auto w-full max-w-[44rem] shrink-0 px-4 pb-3">
                    <PromptInput
                      label={labels.box}
                      status={status}
                      onStop={desk.stop}
                      draftKey={draftKey}
                      accept={addFiles && uploads.accept}
                      // Without it a file that is dropped here would open in place of the page.
                      onFiles={(chosen, { rejected }) => take(chosen, rejected)}
                      dropOnPage
                      onSubmit={({ text }) => ask(text)}
                    >
                      <Reach box={box} />
                      <PromptInputTextarea
                        id={boxId}
                        label={labels.box}
                        placeholder={labels.placeholder}
                        submitHint={labels.keys}
                      />
                      <PromptInputToolbar>
                        {addFiles && <PromptInputAttach label={labels.add} tooltip={labels.add} />}
                        <PromptInputSubmit sendLabel={labels.send} stopLabel={labels.stop} />
                      </PromptInputToolbar>
                    </PromptInput>
                    <p
                      role="status"
                      className="wrap-anywhere m-0 px-3 text-destructive text-sm not-empty:pt-2"
                    >
                      {trouble}
                    </p>
                    <p className="wrap-anywhere m-0 px-3 pt-2 text-muted-foreground text-xs/5">
                      {notice}
                    </p>
                  </div>
                </div>
                {file && place && (
                  <section
                    aria-label={labels.reader}
                    onKeyDown={(event) => {
                      if (event.key !== "Escape" || event.defaultPrevented) return;
                      event.preventDefault();
                      close();
                    }}
                    className="col-start-1 row-start-1 min-h-0 min-w-0 border-border bg-background @min-[56rem]/pane:col-start-2 @min-[56rem]/pane:border-s"
                  >
                    <Reader
                      file={file}
                      place={place}
                      onPage={(page) => setPlace({ ...place, page })}
                      onClose={close}
                      renderPage={renderPage}
                      level={headingLevel === 1 ? 2 : 3}
                      locale={locale}
                      timeZone={timeZone}
                      labels={labels}
                    />
                  </section>
                )}
              </div>
            </ListDetailContent>
          </ListDetail>
        </div>
      </div>
    </DateSettingsProvider>
  );
}

/** Only what stands in a PromptInput gets at its text and its dialog for files. This hands them out. */
function Reach({ box }: { box: RefObject<UsePromptInputReturn | null> }) {
  const prompt = usePromptInput();
  useImperativeHandle(box, () => prompt, [prompt]);
  return null;
}
