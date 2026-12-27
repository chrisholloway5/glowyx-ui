"use client";

import { cn } from "cn";
import {
  Button,
  ChatNotice,
  ChatNoticeDescription,
  ChatNoticeTitle,
  Conversation,
  ConversationContent,
  ConversationJump,
  ConversationList,
  ConversationListActions,
  ConversationListGroup,
  ConversationListItem,
  type ConversationListProps,
  ConversationListRename,
  ConversationListSearch,
  DateSettingsProvider,
  findText,
  IconButton,
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailList,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  type ModelPickerModel,
  PromptSuggestion,
  PromptSuggestions,
  Skeleton,
  SkipLink,
  type UsePromptInputReturn,
  useConversation,
  useConversationGroups,
  useKeyboardInset,
} from "glowyx-ui";
import { ListTreeIcon, SquarePenIcon, Trash2Icon, XIcon } from "lucide-react";
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { columns, type Feedback, type Rating, TurnView, wordsIn } from "./ai-chat-answer";
import {
  type Labels,
  files as ourFiles,
  labels as ourLabels,
  locale as ourLocale,
  models as ourModels,
  now as ourNow,
  previews as ourPreviews,
  sample as ourSample,
  starters as ourStarters,
  text as ourText,
  timeZone as ourTimeZone,
} from "./ai-chat-data";
import { type FileRules, Prompt, type PromptProps } from "./ai-chat-prompt";
import { type Sample, useSampleChat } from "./ai-chat-sample";
import type { Chat, Summary, Turn } from "./ai-chat-types";

export interface AiChatProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** Your assistant: what it has said, and what the page asks of it. Without it the sample answers. */
  chat?: Chat;
  /** The conversations and answers of the sample. */
  sample?: Sample;
  title?: string;
  /** Your logo or name, over the list. Default: the title. */
  brand?: ReactNode;
  greeting?: string;
  /** Stays beside the box: that a model writes here, and can be wrong. */
  notice?: string;
  starters?: readonly string[];
  /** The first words of each conversation, by its id. They tell two with the same title apart, and the search finds them. */
  previews?: Readonly<Record<string, string>>;
  /** The address of a conversation, so that it opens in a new tab too. Without it each is a button. */
  hrefOf?: ((id: string) => string) | undefined;
  /** Whether the first conversations of the list are on their way. */
  loading?: boolean | undefined;
  /** Whether the open conversation is on its way. */
  opening?: boolean;
  hasMore?: ConversationListProps["hasMore"] | undefined;
  onLoadMore?: ConversationListProps["onLoadMore"] | undefined;
  /** What may go along with a question, `null` for nothing. A file that is dropped then gets an answer in words. */
  files?: FileRules | null;
  /** Reads or uploads a file before it goes along. Throw when it can't be read. */
  readFile?: PromptProps["readFile"];
  models?: readonly ModelPickerModel[];
  /** The id of the chosen one. Default: the first, and then the one that somebody chose. */
  model?: string;
  onModelChange?: (model: string) => void;
  /** What people said of answers, by the id of the answer. */
  defaultRatings?: Readonly<Record<string, Rating>>;
  onRate?: ((id: string, rating: Rating | null) => void) | undefined;
  /** Takes what is wrong with an answer. Without it nobody is asked, since nobody would read it. */
  onFeedback?: ((id: string, feedback: Feedback) => unknown) | undefined;
  /** The level of the page's heading. */
  headingLevel?: 1 | 2;
  labels?: Partial<Labels>;
  locale?: string;
  timeZone?: string;
  /** The time on the server, for "Today" and "Yesterday" in its HTML. The reader's own clock counts after that. */
  now?: string | number;
}

/** Earlier conversations, the open one with what each answer stands on beside it, and a box to ask in. */
export function AiChat({ chat, sample = ourSample, now, ...props }: AiChatProps) {
  return chat ? (
    <Page {...props} chat={chat} now={now} />
  ) : (
    <WithSample {...props} sample={sample} now={now ?? ourNow} />
  );
}

function WithSample({ sample, ...props }: Omit<PageProps, "chat"> & { sample: Sample }) {
  return <Page {...props} chat={useSampleChat(sample)} />;
}

type PageProps = Omit<AiChatProps, "chat" | "sample" | "now"> & {
  chat: Chat;
  now: string | number | undefined;
};

function Page({
  chat,
  title = ourText.title,
  brand,
  greeting = ourText.greeting,
  notice = ourText.notice,
  starters = ourStarters,
  previews = ourPreviews,
  hrefOf,
  loading = false,
  opening = false,
  hasMore,
  onLoadMore,
  files = ourFiles,
  readFile,
  models = ourModels,
  model: givenModel,
  onModelChange,
  defaultRatings = {},
  onRate,
  onFeedback,
  headingLevel = 1,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  now,
  className,
  ...props
}: PageProps) {
  const labels = useMemo(() => ({ ...ourLabels, ...ownLabels }), [ownLabels]);
  const { chats, chatId, messages, status, openChat, newChat } = chat;
  const [isOpen, setOpen] = useState(true);
  const [ownModel, setOwnModel] = useState<string | null>(null);
  const box = useRef<UsePromptInputReturn>(null);
  const boxId = useId();
  const { ref: keyboard } = useKeyboardInset();
  const isBusy = status === "submitted" || status === "streaming";

  // What was pressed to ask is often gone by now, and the focus with it. Then it goes to where the next question is
  // written, but not where that would open a keyboard over the answer.
  const before = useRef(isBusy);
  useEffect(() => {
    const hasBegun = isBusy && !before.current;
    before.current = isBusy;
    const { activeElement } = document;
    const isLost = !activeElement || activeElement === document.body;
    if (hasBegun && isLost && matchMedia("(any-pointer: fine)").matches) box.current?.focus();
  }, [isBusy]);

  const [shown, setShown] = useState(() => ({ id: chatId, visit: 0, known: idsOf(messages) }));
  if (shown.id !== chatId) {
    // A new conversation that has just got its first question is still the same one.
    const isSame = shown.id === null && isBusy;
    setShown({
      id: chatId,
      visit: isSame ? shown.visit : shown.visit + 1,
      known: isSame ? shown.known : idsOf(messages),
    });
  }

  const name = chats.find(({ id }) => id === chatId)?.title.trim() || labels.newChat;
  const Title = `h${headingLevel}` as "h1";
  const Heading = `h${headingLevel + 1}` as "h2";
  const begin = () => {
    newChat();
    setOpen(true);
    box.current?.focus();
  };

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
            open={isOpen}
            onOpenChange={setOpen}
            listWidth="19rem"
            className="min-h-0 flex-1"
          >
            <ListDetailList
              label={labels.list}
              className="scroll-pt-28 bg-(--chat-side) [--chat-side:color-mix(in_oklab,var(--muted)_45%,var(--background))]"
            >
              <History
                chat={chat}
                brand={brand ?? <span aria-hidden="true">{title}</span>}
                previews={previews}
                hrefOf={hrefOf}
                loading={loading}
                hasMore={hasMore}
                onLoadMore={onLoadMore}
                onOpen={(id) => {
                  openChat(id);
                  setOpen(true);
                }}
                onNew={begin}
                headingLevel={headingLevel}
                labels={labels}
              />
            </ListDetailList>
            <ListDetailContent label={labels.conversation} className="flex min-h-0 flex-col">
              <Conversation
                // Another conversation begins at its own place.
                key={shown.visit}
                status={status}
                label={name}
                follow="turn"
                labels={labels.news}
                className="@container/talk min-h-40 flex-1"
              >
                <div className="flex min-w-0 items-center gap-1 border-border border-b px-2 py-1.5">
                  <ListDetailBack
                    label={labels.list}
                    className="[&_[data-slot=list-detail-back-label]]:sr-only"
                  />
                  <Heading className="wrap-anywhere m-0 line-clamp-2 min-w-0 flex-1 px-2 font-medium text-sm">
                    {name}
                  </Heading>
                  <Questions messages={messages} labels={labels} />
                  <IconButton
                    label={labels.newChat}
                    variant="ghost"
                    onClick={begin}
                    className="@min-[44rem]/list-detail:hidden"
                  >
                    <SquarePenIcon />
                  </IconButton>
                </div>
                <ConversationContent className="[--glowyx-conversation-width:60rem]">
                  {opening ? (
                    <Opening label={labels.loading} />
                  ) : messages.length === 0 ? (
                    <Beginning
                      greeting={greeting}
                      starters={starters}
                      onStarter={(starter) => {
                        box.current?.setText(starter);
                        box.current?.focus();
                      }}
                      headingLevel={headingLevel}
                    />
                  ) : (
                    <Turns
                      chat={chat}
                      isBusy={isBusy}
                      known={shown.known}
                      defaultRatings={defaultRatings}
                      onRate={onRate}
                      onFeedback={onFeedback}
                      level={headingLevel === 1 ? 3 : 4}
                      locale={locale}
                      labels={labels}
                    />
                  )}
                </ConversationContent>
                <ConversationJump labels={{ jump: labels.jump }} />
              </Conversation>
              <div className="@container/talk shrink-0">
                <div className="mx-auto w-full max-w-[60rem] px-4 pb-3">
                  <ChatNotice
                    kind="offline"
                    variant="bar"
                    labels={{ ...labels.notice, title: () => labels.offline }}
                  >
                    <ChatNoticeTitle />
                    <ChatNoticeDescription>{labels.offlineHint}</ChatNoticeDescription>
                  </ChatNotice>
                  <div className={columns}>
                    <Prompt
                      chat={chatId ?? "new"}
                      status={status}
                      onAsk={chat.send}
                      onStop={chat.stop}
                      rules={files}
                      readFile={readFile}
                      models={models}
                      model={givenModel ?? ownModel ?? models[0]?.id ?? null}
                      onModelChange={(next) => {
                        setOwnModel(next);
                        onModelChange?.(next);
                      }}
                      box={box}
                      id={boxId}
                      locale={locale}
                      labels={labels}
                    />
                    <p className="wrap-anywhere m-0 min-w-0 px-3 pt-2 text-muted-foreground text-xs/5 @4xl/talk:self-end @4xl/talk:pt-0 @4xl/talk:pb-1">
                      {notice}
                    </p>
                  </div>
                </div>
              </div>
            </ListDetailContent>
          </ListDetail>
        </div>
      </div>
    </DateSettingsProvider>
  );
}

const idsOf = (turns: readonly Turn[]): ReadonlySet<string> => new Set(turns.map(({ id }) => id));

interface HistoryProps
  extends Pick<AiChatProps, "brand" | "hrefOf" | "loading" | "hasMore" | "onLoadMore"> {
  chat: Chat;
  previews: Readonly<Record<string, string>>;
  onOpen: (id: string) => void;
  onNew: () => void;
  headingLevel: 1 | 2;
  labels: Labels;
}

/** The list of all conversations, by days, with a search. */
function History({
  chat: { chats, chatId, renameChat, deleteChat, restoreChat },
  brand,
  previews,
  hrefOf,
  loading,
  hasMore,
  onLoadMore,
  onOpen,
  onNew,
  headingLevel,
  labels,
}: HistoryProps) {
  const [query, setQuery] = useState("");
  const [gone, setGone] = useState<Pick<Summary, "id" | "title"> | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  /** Its buttons go with it, and the focus must be somewhere. */
  const closeUndo = () => {
    setGone(null);
    first.current?.focus();
  };
  const words = query.split(/\s+/).filter(Boolean);
  const found = chats.filter(({ id, title }) =>
    words.every(
      (word) => findText(`${title} ${previews[id] ?? ""}`, word, { limit: 1 }).length > 0,
    ),
  );
  const groups = useConversationGroups(found, {
    getDate: ({ updatedAt }) => updatedAt,
    labels: labels.days,
  });

  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-2 flex h-13 items-center gap-2 bg-(--chat-side) px-3 [@media(max-height:26rem)]:static">
        <div className="min-w-0 flex-1 truncate px-1 font-semibold">{brand}</div>
        <IconButton ref={first} label={labels.newChat} variant="ghost" onClick={onNew}>
          <SquarePenIcon />
        </IconButton>
      </div>
      <ConversationList
        label={labels.list}
        value={chatId}
        onValueChange={onOpen}
        density="comfortable"
        loading={loading}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        labels={labels.chats}
        className="flex-1 px-2 pb-4"
      >
        <div className="sticky top-13 z-1 -mx-2 bg-(--chat-side) px-3 pt-1 pb-2 [@media(max-height:26rem)]:static">
          <ConversationListSearch
            label={labels.search}
            clearLabel={labels.clear}
            value={query}
            onValueChange={setQuery}
          />
        </div>
        {groups.map(({ key, label, items }) => (
          <ConversationListGroup key={key} label={label} headingLevel={headingLevel === 1 ? 2 : 3}>
            {items.map(({ id, title, updatedAt, status }) => (
              <ConversationListItem
                key={id}
                value={id}
                title={title}
                href={hrefOf?.(id)}
                preview={previews[id]}
                date={updatedAt}
                status={status}
                onRename={(next) => renameChat(id, next)}
              >
                <ConversationListActions>
                  <ConversationListRename />
                  <MenuItem
                    variant="destructive"
                    onClick={() => {
                      deleteChat(id);
                      setGone({ id, title });
                    }}
                  >
                    <Trash2Icon aria-hidden="true" />
                    {labels.delete}
                  </MenuItem>
                </ConversationListActions>
              </ConversationListItem>
            ))}
          </ConversationListGroup>
        ))}
      </ConversationList>
      <p role="status" className="sr-only">
        {gone && labels.deleted(gone.title || labels.newChat)}
      </p>
      {gone && (
        // It stays until it is closed: nobody has to be quick to have a conversation back.
        <div className="sticky bottom-0 z-2 flex min-w-0 items-center gap-1 border-border border-t bg-(--chat-side) py-2 ps-4 pe-2 text-sm">
          <p aria-hidden="true" className="wrap-anywhere m-0 min-w-0 flex-1">
            {labels.deleted(gone.title || labels.newChat)}
          </p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              restoreChat(gone.id);
              closeUndo();
              onOpen(gone.id);
            }}
          >
            {labels.undo}
          </Button>
          <IconButton label={labels.close} size="sm" variant="ghost" onClick={closeUndo}>
            <XIcon />
          </IconButton>
        </div>
      )}
    </div>
  );
}

/** All questions of a long conversation, to go back to one. */
function Questions({ messages, labels }: { messages: readonly Turn[]; labels: Labels }) {
  const { scrollToMessage } = useConversation();
  const questions = messages.filter(({ from }) => from === "user");
  if (questions.length < 2) return null;
  return (
    <Menu>
      <MenuTrigger render={<IconButton label={labels.questions} variant="ghost" />}>
        <ListTreeIcon />
      </MenuTrigger>
      <MenuContent align="end" finalFocus={false} className="max-w-80">
        {questions.map((turn) => (
          <MenuItem key={turn.id} onClick={() => void scrollToMessage(turn.id, { focus: true })}>
            <span className="line-clamp-2 min-w-0">{wordsIn(turn)}</span>
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

interface TurnsProps extends Pick<AiChatProps, "onRate" | "onFeedback"> {
  chat: Chat;
  isBusy: boolean;
  /** Those that were there when the conversation was opened. */
  known: ReadonlySet<string>;
  defaultRatings: Readonly<Record<string, Rating>>;
  level: 3 | 4;
  locale: string;
  labels: Labels;
}

function Turns({
  chat,
  isBusy,
  known,
  defaultRatings,
  onRate,
  onFeedback,
  level,
  locale,
  labels,
}: TurnsProps) {
  const { messages } = chat;
  const [editing, setEditing] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Readonly<Record<string, Rating | null>>>(defaultRatings);

  // The same functions from the first word of an answer to its last, whatever the app hands over with each. With others
  // the whole conversation would be drawn anew for every word.
  const latest = useRef({ chat, onRate, onFeedback });
  useEffect(() => {
    latest.current = { chat, onRate, onFeedback };
  });
  const send = useCallback<Chat["send"]>((...all) => latest.current.chat.send(...all), []);
  const resume = useCallback<Chat["resume"]>(() => latest.current.chat.resume(), []);
  const retry = useCallback<Chat["retry"]>((id) => latest.current.chat.retry(id), []);
  const edit = useCallback<Chat["edit"]>((...all) => latest.current.chat.edit(...all), []);
  const showVersion = useCallback<Chat["showVersion"]>(
    (...all) => latest.current.chat.showVersion(...all),
    [],
  );
  const rate = useCallback((id: string, rating: Rating | null) => {
    setRatings((all) => ({ ...all, [id]: rating }));
    latest.current.onRate?.(id, rating);
  }, []);
  const feedback = useCallback(
    (id: string, given: Feedback) => latest.current.onFeedback?.(id, given),
    [],
  );

  return messages.map((turn, at) => (
    <TurnView
      // All versions of a turn are one, so that the arrow between them keeps the focus. A new one is another.
      key={turn.version ? `${messages[at - 1]?.id}/${turn.version.count}` : turn.id}
      send={send}
      resume={resume}
      retry={retry}
      edit={edit}
      showVersion={showVersion}
      turn={turn}
      question={messages[at - 1]?.id}
      isLast={at === messages.length - 1}
      isNew={!known.has(turn.id)}
      isBusy={isBusy}
      isEditing={editing === turn.id}
      onEditing={setEditing}
      rating={ratings[turn.id] ?? null}
      onRate={rate}
      onFeedback={onFeedback && feedback}
      level={level}
      locale={locale}
      labels={labels}
    />
  ));
}

interface BeginningProps {
  greeting: string;
  starters: readonly string[];
  onStarter: (starter: string) => void;
  headingLevel: 1 | 2;
}

/** A conversation without a question. A press on one puts it into the box, where it can still be changed. */
function Beginning({ greeting, starters, onStarter, headingLevel }: BeginningProps) {
  const Greeting = `h${headingLevel + 2}` as "h3";
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <Greeting className="m-0 text-balance font-semibold text-2xl tracking-tight">
        {greeting}
      </Greeting>
      {starters.length > 0 && (
        <PromptSuggestions layout="stack" label={greeting} onSuggestionClick={onStarter}>
          {starters.map((starter) => (
            <PromptSuggestion key={starter} value={starter} />
          ))}
        </PromptSuggestions>
      )}
    </div>
  );
}

function Opening({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-3 self-stretch">
      <p role="status" className="sr-only">
        {label}
      </p>
      <Skeleton className="ms-auto h-11 w-3/5 rounded-lg" />
      <Skeleton className="mt-4 h-4 w-11/12" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-3/5" />
    </div>
  );
}
