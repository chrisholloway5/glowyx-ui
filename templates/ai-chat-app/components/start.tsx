"use client";

import { Heading, SidebarTrigger, useIsomorphicLayoutEffect } from "glowyx-ui";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { addressOf, chatHref, pages, site } from "@/content/site";
import { starters } from "@/content/starters";
import { beginChat } from "@/lib/chats";
import { paint } from "@/lib/paint";
import { AskedWaiting } from "./chat-waiting";
import { later } from "./later";
import { PromptBox } from "./prompt-box";
import { StandInNote } from "./stand-in-note";
import { WithoutScripts } from "./without-scripts";

const ChatView = later(async () => {
  const { ChatView, loadRest } = await import("./chat-view");
  loadRest();
  return ChatView;
}, AskedWaiting);

/**
 * The first page. A question that is asked here opens its conversation in the same page, under the address of the
 * conversation. Next's router would fetch another page for it, and without a connection the browser would then show its own
 * page for faults in place of what somebody has just written.
 */
export function Start() {
  const isAsked = addressOf(usePathname()).replace(/\/$/, "") === pages.chat.href;
  useEffect(() => void ChatView.load(), []);
  return isAsked ? <ChatView /> : <Box />;
}

/** A box of cards, each with a question to begin with, and in front the sheet to write one on, always in view. */
function Box() {
  const ask = (question: string, files?: readonly string[]) => {
    window.history.pushState(null, "", chatHref(beginChat(question, files)));
    return true;
  };

  return (
    <main id="main" className="flex min-h-dvh flex-1 flex-col print:min-h-0">
      <div className="flex min-h-14 items-center px-2 lg:px-1">
        <SidebarTrigger label="Conversations and pages" className="noscript:hidden print:hidden" />
      </div>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-end sm:px-6 lg:justify-center">
        <Heading
          level={1}
          className="mb-6 text-balance px-4 font-extrabold text-4xl leading-[1.05] tracking-tight sm:mb-8 sm:px-0 sm:text-5xl"
        >
          What would you like to know?
        </Heading>
        <ul aria-label="Questions to begin with" className="flex list-none flex-col p-0">
          {/* Each card goes on under the next one, further than its round corners reach. */}
          {starters.map(({ tab, question }, place) => (
            <li key={tab} style={paint(place)} className="group/card isolate -mb-12 flex flex-col">
              <button
                type="button"
                onClick={() => ask(question)}
                className="group flex scroll-mb-40 flex-col items-stretch text-start text-ink outline-none transition-transform duration-200 ease-out hover:-translate-y-1.5 focus-visible:-translate-y-1.5 motion-reduce:transition-none"
              >
                <span
                  style={{
                    marginInlineStart: place < starters.length - 1 ? `${place * 19}%` : "auto",
                  }}
                  className="-mb-px w-fit min-w-[22%] rounded-t-lg bg-(--paint) px-3 pt-1 pb-0.5 font-bold text-[0.8125rem] group-first/card:ps-4 group-last/card:pe-4"
                >
                  {tab}
                </span>
                {/* The first and the last tab stand at the very edge: a round corner under them would leave a gap. */}
                <span className="block rounded-t-lg bg-(--paint) px-4 pt-2.5 pb-16 font-semibold leading-snug group-first/card:rounded-ss-none group-last/card:rounded-se-none group-focus-visible:underline group-focus-visible:decoration-2 group-focus-visible:underline-offset-4">
                  {question}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="sticky bottom-[min(0px,calc(100dvh-22rem))] z-1 rounded-t-2xl bg-background px-3 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 sm:pt-5 lg:rounded-b-2xl">
          <WithoutScripts>A script takes your question along and brings the answer.</WithoutScripts>
          <div className="noscript:hidden">
            <Question ask={ask} />
            <StandInNote />
          </div>
        </div>
      </div>
    </main>
  );
}

/**
 * The sheet to write on. A file from the page of files comes along in the address, which nobody knows while the
 * page is built. The sheet doesn't wait for it: a second one in its place would lose what somebody has written
 * on the first before the page woke up.
 */
function Question({ ask }: { ask: (text: string, files: readonly string[]) => boolean }) {
  const [file, setFile] = useState<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <Suspense>
        <FileOfAddress onFile={setFile} />
      </Suspense>
      <PromptBox
        key={file}
        onAsk={ask}
        field={field}
        files={file ? [file] : []}
        autoFocus={Boolean(file)}
        minRows={2}
        draftKey={`${site.keptAs}-new`}
      />
    </>
  );
}

/** Draws nothing, and says which file the address names. */
function FileOfAddress({ onFile }: { onFile: (file: string | null) => void }) {
  const file = useSearchParams().get("file");
  useIsomorphicLayoutEffect(() => onFile(file), [file, onFile]);
  return null;
}
