"use client";

import {
  Badge,
  Button,
  ChatNotice,
  ChatNoticeDescription,
  ChatNoticeTitle,
  type ChatStatus,
  Conversation,
  ConversationContent,
  ConversationJump,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  useConversation,
  useHotkey,
  useKeyboardInset,
} from "glowyx-ui";
import {
  ChevronDown,
  ChevronUp,
  Ellipsis,
  FileDown,
  GalleryVerticalEnd,
  Pencil,
} from "lucide-react";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { keys } from "@/content/keys";
import { chatHref } from "@/content/site";
import { askNext, rename, stop, useAnswering, useHeads } from "@/lib/chats";
import { entryOf } from "@/lib/entries";
import { plainOf } from "@/lib/gist";
import { placeInAddress } from "@/lib/place";
import { saveFile } from "@/lib/save-file";
import { type Settings, useSettings } from "@/lib/settings";
import { asMarkdown } from "@/lib/take-along";
import { turnsOf } from "@/lib/tree";
import type { Answer, Chat, Source } from "@/lib/types";
import { useReading } from "@/lib/use-reading";
import { ChatActions } from "./chat-actions";
import { DeskBar } from "./desk-bar";
import { later } from "./later";
import { SourcesContext } from "./markdown";
import { PromptBox } from "./prompt-box";
import { QuestionTabs } from "./question-tabs";
import { RunningCard } from "./running-card";
import { StandInNote } from "./stand-in-note";
import { Turns } from "./turns";

/** The page doesn't wait for these. They come after it, so that they are there also when the connection goes. */
const Register = later(
  () => import("./register").then((file) => file.Register),
  () => (
    <p role="status" className="absolute inset-0 z-3 rounded-t-2xl bg-background p-8">
      The register comes as soon as there is a connection.
    </p>
  ),
);
const NewTitle = later(
  () => import("./new-title").then((file) => file.NewTitle),
  ({ title }) => title,
);
const SourceDrawer = later(() => import("./source-drawer").then((file) => file.SourceDrawer));

export function loadRest() {
  for (const part of [Register, NewTitle, SourceDrawer]) void part.load();
}

/** The longest answer that a screen reader reads out by itself, in letters. That is about a minute. */
const SHORT = 1200;

function statusOf(answer: Answer | undefined): ChatStatus {
  if (answer?.state === "running") return answer.text ? "streaming" : "submitted";
  return answer?.state === "failed" && answer.trouble !== "length" ? "error" : "idle";
}

/** What a screen reader hears of an answer once it is there. */
function sayingOf(answer: Answer | undefined, aloud: Settings["aloud"]) {
  const text = answer?.text ?? "";
  const isWhole = aloud === "whole" || (aloud === "short" && text.length <= SHORT);
  if (isWhole) return { announce: "answer" as const };
  const words = plainOf(text).split(" ").length;
  return {
    announce: "status" as const,
    labels: { finished: `The answer is complete. It has ${words} words.` },
  };
}

/** One conversation: the bar on the desk, the sheet with cards and answers, and the tabs at its edge. */
export function Talk({ chat }: { chat: Chat }) {
  const { aloud } = useSettings();
  const turns = useMemo(() => turnsOf(chat), [chat]);
  const viewport = useRef<HTMLElement>(null);
  const keyboard = useKeyboardInset();
  const last = turns.at(-1)?.answer;
  const status = statusOf(last);
  useEffect(loadRest, []);

  return (
    <Conversation
      ref={keyboard.ref}
      label={`Conversation: ${chat.title}`}
      follow="turn"
      status={status}
      viewportRef={viewport}
      {...sayingOf(last, aloud)}
      className="h-[calc(100dvh-var(--glowyx-keyboard-inset,0px))] print:block"
    >
      <Inside chat={chat} turns={turns} status={status} viewport={viewport} />
    </Conversation>
  );
}

interface InsideProps {
  chat: Chat;
  turns: ReturnType<typeof turnsOf>;
  status: ChatStatus;
  viewport: RefObject<HTMLElement | null>;
}

function Inside({ chat, turns, status, viewport }: InsideProps) {
  const { id } = chat;
  const { scrollToMessage } = useConversation();
  const { keeps } = useHeads();
  const [since] = useState(() => Date.now());
  const reading = useReading(viewport, turns.length);
  const entries = useMemo(() => turns.map(entryOf), [turns]);
  const [isClosed, setClosed] = useState(false);
  const [source, setSource] = useState<Source>();
  const [isLooking, setLooking] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [isNaming, setNaming] = useState(false);
  /** The question that a key is leading to, by its place. */
  const goal = useRef<number | null>(null);

  const at = Math.max(
    0,
    entries.findIndex((entry) => entry.id === reading.id),
  );
  const current = entries[at];
  const last = turns.at(-1)?.answer?.id;
  const isAnswering = useAnswering(id);

  // What was pressed to ask is often gone by now, and the focus with it. Then it goes to where the next question is
  // written, but not where that would open a keyboard over the answer.
  // biome-ignore lint/correctness/useExhaustiveDependencies: again for each answer
  useEffect(() => {
    const isLost = !document.activeElement || document.activeElement === document.body;
    if (isAnswering && isLost && matchMedia("(any-pointer: fine)").matches)
      field.current?.focus({ preventScroll: true });
  }, [isAnswering, last]);

  const go = (question: string, how: { behavior?: "instant"; focus?: boolean } = {}) => {
    setClosed(false);
    window.history.replaceState(null, "", chatHref(id, question));
    return scrollToMessage(question, { focus: true, ...how });
  };
  const step = (by: 1 | -1) => {
    // Another press on the way there counts on from where it leads. Back leads first to the beginning of what is
    // read, and from there to the one before.
    const from = goal.current ?? at;
    const next = goal.current === null && by < 0 && reading.isPast ? at : from + by;
    const entry = entries[next];
    if (!entry) return;
    goal.current = next;
    void go(entry.id, { focus: false }).then(() => {
      // Any key stops the way there, also the one that is about to count on from this goal. So that one comes first.
      setTimeout(() => {
        if (goal.current === next) goal.current = null;
      });
    });
  };
  const close = () => {
    setClosed(false);
    toggle.current?.focus();
  };

  // A link to a question opens the conversation there.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, as the page opens
  useEffect(() => {
    const open = () => {
      const question = placeInAddress();
      if (question) void scrollToMessage(question, { behavior: "instant" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  useHotkey(keys.register, () => (isClosed ? close() : setClosed(true)));
  useHotkey(keys.before, () => step(-1), { inFields: true, repeat: true });
  useHotkey(keys.after, () => step(1), { inFields: true, repeat: true });
  useHotkey("escape", close, { enabled: isClosed });

  const opens = useMemo(
    () => ({
      sources: [],
      onOpen: (next: Source) => {
        setSource(next);
        setLooking(true);
      },
    }),
    [],
  );

  return (
    <SourcesContext.Provider value={opens}>
      <main
        id="main"
        className="@container/talk mx-auto flex min-h-0 w-full max-w-[80rem] flex-1 flex-col print:block"
      >
        <DeskBar
          size="line"
          title={
            isNaming ? (
              <NewTitle
                title={chat.title}
                onDone={() => setNaming(false)}
                onRename={(name) => void rename(id, name)}
              />
            ) : (
              chat.title
            )
          }
          actions={
            <div className="flex shrink-0 items-center gap-0.5 @2xl/talk:pe-12 @min-[60rem]/talk:pe-52 print:hidden">
              {chat.sample && (
                <Badge variant="outline" className="me-1 border-current @max-lg/talk:hidden">
                  Sample
                </Badge>
              )}
              {entries.length > 1 && (
                <>
                  <IconButton
                    size="sm"
                    label="Question before"
                    shortcut={keys.before}
                    onClick={() => step(-1)}
                    className="@max-lg/talk:hidden"
                  >
                    <ChevronUp />
                  </IconButton>
                  <IconButton
                    size="sm"
                    label="Next question"
                    shortcut={keys.after}
                    onClick={() => step(1)}
                    className="@max-lg/talk:hidden"
                  >
                    <ChevronDown />
                  </IconButton>
                  <Button
                    ref={toggle}
                    size="sm"
                    variant={isClosed ? "default" : "ghost"}
                    aria-expanded={isClosed}
                    aria-label={`Register, question ${at + 1} of ${entries.length}`}
                    onClick={() => setClosed((is) => !is)}
                    className="gap-1.5 px-2.5 tabular-nums"
                  >
                    <GalleryVerticalEnd aria-hidden="true" />
                    {at + 1} / {entries.length}
                  </Button>
                </>
              )}
              <Menu>
                <MenuTrigger
                  render={
                    <IconButton size="sm" label="What to do with this conversation">
                      <Ellipsis />
                    </IconButton>
                  }
                />
                <MenuContent align="end">
                  <MenuItem onClick={() => setNaming(true)}>
                    <Pencil />
                    Rename
                  </MenuItem>
                  <MenuItem
                    onClick={() => saveFile(`${chat.title}.md`, asMarkdown(chat), "text/markdown")}
                  >
                    <FileDown />
                    Save as a file
                  </MenuItem>
                  <MenuSeparator />
                  <ChatActions head={chat} isOpen />
                </MenuContent>
              </Menu>
            </div>
          }
        />
        {/* On paper all of it stands one below the other, and not only what is in view. */}
        <div className="flex min-h-0 flex-1 print:block">
          <div className="relative flex min-w-0 flex-1 flex-col rounded-t-2xl bg-background print:block">
            <div className="relative flex min-h-0 flex-1 flex-col overflow-clip rounded-t-2xl print:block print:overflow-visible">
              <div inert={isClosed} className="flex min-h-0 flex-1 flex-col print:block">
                <RunningCard entry={current} isShown={reading.isPast} onGo={go} />
                <ConversationContent width="full" className="px-0! py-0!">
                  <Turns chat={id} turns={turns} since={since} />
                </ConversationContent>
                <ConversationJump />
              </div>
              {isClosed && (
                <Register
                  chat={chat}
                  entries={entries}
                  current={current?.id ?? null}
                  onGo={(question) => go(question, { behavior: "instant" })}
                />
              )}
            </div>
            <div className="w-full max-w-[53rem] px-3 pt-1 print:hidden pb-[max(0.5rem,calc(env(safe-area-inset-bottom)-var(--glowyx-keyboard-inset,0px)))] @lg/talk:px-6 @2xl/talk:ps-16 @2xl/talk:pe-10">
              <ChatNotice kind="offline" variant="bar">
                <ChatNoticeTitle />
                <ChatNoticeDescription>
                  What you ask now goes out by itself later.
                </ChatNoticeDescription>
              </ChatNotice>
              {!keeps && (
                <ChatNotice kind="info" variant="bar" live={false}>
                  <ChatNoticeTitle>This browser keeps nothing</ChatNoticeTitle>
                  <ChatNoticeDescription>
                    Your conversations are here until you close the page.
                  </ChatNoticeDescription>
                </ChatNotice>
              )}
              <PromptBox
                key={id}
                field={field}
                status={status === "error" ? "idle" : status}
                onStop={() => stop(id)}
                draftKey={id}
                placeholder="Ask on"
                onAsk={(text, files) => {
                  setClosed(false);
                  return askNext(id, text, files);
                }}
              />
              <StandInNote />
            </div>
          </div>
          <QuestionTabs
            chat={id}
            entries={entries}
            current={current?.id ?? null}
            onGo={go}
            onRegister={() => setClosed(true)}
          />
        </div>
      </main>
      {source && (
        <SourceDrawer source={source} open={isLooking} onClose={() => setLooking(false)} />
      )}
    </SourcesContext.Provider>
  );
}
