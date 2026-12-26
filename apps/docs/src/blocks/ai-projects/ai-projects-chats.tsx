"use client";

import {
  Button,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger,
  RelativeTime,
  SearchField,
  Spinner,
} from "glowyx-ui";
import { CircleAlertIcon, EllipsisIcon, FolderInputIcon, FolderOutputIcon } from "lucide-react";
import { type RefObject, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { isFound, MANY } from "./ai-projects-all";
import type { Labels } from "./ai-projects-data";
import type { Project, ProjectChat } from "./ai-projects-types";

/** So many stand there before one asks for all. */
const FIRST = 10;

export interface ChatsProps {
  heading: RefObject<HTMLHeadingElement | null>;
  project: Project;
  /** Where a chat can go. */
  others: readonly Project[];
  /** Without `to` it goes out of all projects. */
  onMove: ((chat: ProjectChat, to?: Project) => void) | undefined;
  level: 2 | 3;
  labels: Labels;
}

/** The chats of a project, the newest first. */
export function Chats({
  heading,
  project: { chats, instructionsAt, people = [], isAway },
  others,
  onMove,
  level,
  labels,
}: ChatsProps) {
  const [query, setQuery] = useState("");
  const [isAll, setAll] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const headingId = useId();
  const Heading = `h${level}` as "h2";
  const isSearching = query.trim() !== "";
  const found = chats.filter(({ title, preview, by }) =>
    isFound(`${title} ${preview} ${by}`, query),
  );
  // One more alone isn't worth a button.
  const shown = isAll || isSearching || found.length <= FIRST + 1 ? found : found.slice(0, FIRST);

  return (
    <section aria-labelledby={headingId} className="mt-10">
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Heading
          ref={heading}
          id={headingId}
          tabIndex={-1}
          className="m-0 rounded-sm font-semibold text-lg focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
        >
          {labels.chats}
        </Heading>
        {chats.length > MANY && (
          <SearchField
            size="sm"
            aria-label={labels.searchChats}
            placeholder={labels.searchChats}
            clearLabel={labels.clear}
            resultText={labels.found(found.length)}
            value={query}
            onValueChange={setQuery}
            className="max-w-72"
          />
        )}
      </div>
      {chats.length === 0 ? (
        <p className="wrap-anywhere mt-2 mb-0 text-muted-foreground text-sm">
          {isAway ? labels.noChatsAway : labels.noChats}
        </p>
      ) : (
        found.length === 0 && (
          <p className="wrap-anywhere mt-4 mb-0 text-muted-foreground text-sm">
            {labels.noChat(query.trim())}
          </p>
        )
      )}
      <ul
        ref={list}
        aria-labelledby={headingId}
        className="m-0 mt-2 list-none divide-y divide-border p-0 empty:hidden"
      >
        {shown.map((chat) => (
          <Row
            key={chat.id}
            chat={chat}
            isEarlier={
              instructionsAt !== undefined &&
              chat.startedAt !== undefined &&
              chat.startedAt < instructionsAt
            }
            hasMany={people.length > 1}
            others={others}
            onMove={onMove}
            labels={labels}
          />
        ))}
      </ul>
      {shown.length < found.length && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => {
            flushSync(() => setAll(true));
            // The button is gone: on with the first one that is new.
            list.current?.querySelectorAll<HTMLElement>("li > a")[FIRST]?.focus();
          }}
        >
          {labels.allChats(found.length)}
        </Button>
      )}
    </section>
  );
}

interface RowProps extends Pick<ChatsProps, "others" | "onMove" | "labels"> {
  chat: ProjectChat;
  /** Whether it began before the instructions were changed. */
  isEarlier: boolean;
  /** Whether it has to be said who began it. */
  hasMany: boolean;
}

function Row({ chat, isEarlier, hasMany, others, onMove, labels }: RowProps) {
  const { title, href, preview, by, updatedAt, status } = chat;
  return (
    <li className="group relative flex min-w-0 items-start gap-2">
      <a
        href={href}
        className="-mx-1 min-w-0 flex-1 rounded-md px-1 py-3 text-foreground no-underline [&:hover_[data-title]]:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
      >
        <span data-title="" className="wrap-anywhere line-clamp-2 font-medium text-[0.9375rem]">
          {title}
        </span>
        {preview && (
          <span className="wrap-anywhere mt-0.5 line-clamp-2 text-muted-foreground text-sm">
            {preview}
          </span>
        )}
        <span className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-muted-foreground text-xs/5">
          <span className="wrap-anywhere min-w-0">
            {hasMany && by && (
              <>
                {by}
                {", "}
              </>
            )}
            <RelativeTime value={updatedAt} />
          </span>
          {isEarlier && <span>{labels.before}</span>}
          {status === "running" && (
            <span className="flex items-center gap-1.5 text-foreground">
              <Spinner size="sm" aria-hidden="true" />
              {labels.running}
            </span>
          )}
          {status === "failed" && (
            <span className="flex items-center gap-1.5 text-destructive">
              <CircleAlertIcon aria-hidden="true" className="size-3.5" />
              {labels.failed}
            </span>
          )}
        </span>
      </a>
      {onMove && (
        <Menu>
          <MenuTrigger
            render={
              <IconButton
                label={labels.chatOptions(title)}
                size="sm"
                variant="ghost"
                className="mt-2 text-muted-foreground"
              />
            }
          >
            <EllipsisIcon />
          </MenuTrigger>
          <MenuContent align="end">
            {others.length > 0 && (
              <MenuSub>
                <MenuSubTrigger>
                  <FolderInputIcon aria-hidden="true" />
                  {labels.moveTo}
                </MenuSubTrigger>
                <MenuContent className="max-w-72">
                  {others.map((other) => (
                    <MenuItem key={other.id} onClick={() => onMove(chat, other)}>
                      <span className="wrap-anywhere line-clamp-2">{other.name}</span>
                    </MenuItem>
                  ))}
                </MenuContent>
              </MenuSub>
            )}
            <MenuItem onClick={() => onMove(chat)}>
              <FolderOutputIcon aria-hidden="true" />
              {labels.takeOut}
            </MenuItem>
          </MenuContent>
        </Menu>
      )}
    </li>
  );
}
