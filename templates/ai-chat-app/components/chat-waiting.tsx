"use client";

import { Skeleton } from "glowyx-ui";
import { useSearchParams } from "next/navigation";
import { pages } from "@/content/site";
import { useChat } from "@/lib/chats";
import { paint } from "@/lib/paint";
import { turnsOf } from "@/lib/tree";
import { DeskBar } from "./desk-bar";
import { WithoutScripts } from "./without-scripts";

/** Stands there until the browser has looked the conversation up. */
export function ChatWaiting({ asked }: { asked?: string }) {
  return (
    <main
      id="main"
      className="@container/talk mx-auto flex h-dvh w-full max-w-[80rem] flex-1 flex-col"
    >
      <DeskBar size="line" title={pages.chat.title} />
      <div className="flex min-h-0 flex-1">
        <div
          aria-busy="true"
          className="min-w-0 flex-1 overflow-y-auto overflow-x-clip rounded-t-2xl bg-background"
        >
          <div
            style={paint(0)}
            className="wrap-anywhere min-h-18 whitespace-pre-wrap bg-(--paint) px-4 py-4 font-extrabold font-heading text-ink text-xl leading-tight tracking-tight @lg/talk:px-8 @2xl/talk:ps-20"
          >
            {asked}
          </div>
          <div className="grid max-w-3xl gap-3 px-4 py-6 @lg/talk:px-8 @2xl/talk:ps-20">
            <WithoutScripts>
              A conversation is kept by your browser, and a script has to fetch it from there.
            </WithoutScripts>
            {asked && (
              <p role="status">
                Your question is kept here, and goes out as soon as there is a connection.
              </p>
            )}
            {["w-11/12", "w-full", "w-10/12", "w-7/12"].map((width) => (
              <Skeleton key={width} className={`h-4 noscript:hidden ${width}`} />
            ))}
          </div>
        </div>
        <div className="hidden w-12 shrink-0 @2xl/talk:block @min-[60rem]/talk:w-52" />
      </div>
    </main>
  );
}

/** The question that was just asked, for as long as there is no way to fetch what shows a whole conversation. */
export function AskedWaiting() {
  const chat = useChat(useSearchParams().get("c"));
  return <ChatWaiting asked={chat ? turnsOf(chat).at(-1)?.question.text : undefined} />;
}
