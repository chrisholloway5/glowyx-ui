"use client";

import { cn } from "cn";
import {
  AvatarGroup,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  findText,
  RelativeTime,
  SearchField,
  Skeleton,
} from "glowyx-ui";
import { ChevronRightIcon, PlusIcon } from "lucide-react";
import { type ReactNode, type RefObject, useState } from "react";
import type { Labels } from "./ai-projects-data";
import type { Project } from "./ai-projects-types";

/** From so many entries on a list has a search. */
export const MANY = 7;

/** Whether each word of a search stands in one of these texts, of which some may be missing. */
export const isFound = (texts: readonly (string | undefined)[], query: string) => {
  const text = texts.filter(Boolean).join("\n");
  return query
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => findText(text, word, { limit: 1 }).length > 0);
};

export const titleClasses =
  "wrap-anywhere m-0 text-balance rounded-sm font-semibold text-2xl tracking-tight @2xl/projects:text-3xl focus-visible:outline-hidden";

export interface AllProjectsProps {
  title: string;
  emptyTitle: string;
  empty: string;
  projects: readonly Project[];
  loading: boolean;
  heading: RefObject<HTMLHeadingElement | null>;
  hrefOf: ((id: string | null) => string) | undefined;
  onOpen: (id: string) => void;
  onNew: (() => void) | undefined;
  onBringBack: ((project: Project) => void) | undefined;
  level: 1 | 2;
  labels: Labels;
}

/** All projects as cards, and those that were put away below. */
export function AllProjects({
  title,
  emptyTitle,
  empty,
  projects,
  loading,
  heading,
  hrefOf,
  onOpen,
  onNew,
  onBringBack,
  level,
  labels,
}: AllProjectsProps) {
  const [query, setQuery] = useState("");
  const Title = `h${level}` as "h1";
  const Heading = `h${level + 1}` as "h2";
  const byDate = [...projects].sort((one, other) => other.updatedAt - one.updatedAt);
  const here = byDate.filter(({ isAway }) => !isAway);
  const away = byDate.filter(({ isAway }) => isAway);
  const found = here.filter(({ name, description }) => isFound([name, description], query));
  const isEmpty = !loading && here.length === 0;
  const newOne = onNew && (
    <Button onClick={onNew}>
      <PlusIcon aria-hidden="true" />
      {labels.newProject}
    </Button>
  );
  const link = (id: string, children: ReactNode, className: string) => (
    <Way
      href={hrefOf?.(id)}
      onOpen={() => onOpen(id)}
      className={cn("text-foreground hover:underline", className)}
    >
      {children}
    </Way>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <Title ref={heading} tabIndex={-1} className={titleClasses}>
          {title}
        </Title>
        {!isEmpty && newOne}
      </div>
      {here.length > MANY && !loading && (
        <SearchField
          aria-label={labels.searchProjects}
          placeholder={labels.searchProjects}
          clearLabel={labels.clear}
          value={query}
          onValueChange={setQuery}
          className="mt-6 max-w-md"
        />
      )}
      {loading && <Waiting label={labels.loading} />}
      {isEmpty && (
        <div className="mt-6 flex max-w-xl flex-col items-start gap-5 rounded-xl border border-border border-dashed p-6 @2xl/projects:p-10">
          <div>
            <Heading className="wrap-anywhere m-0 font-semibold text-lg">{emptyTitle}</Heading>
            <p className="wrap-anywhere mt-2 mb-0 text-pretty text-muted-foreground">{empty}</p>
          </div>
          {newOne}
        </div>
      )}
      <p role="status" className="wrap-anywhere m-0 text-muted-foreground not-empty:mt-8">
        {!loading && !isEmpty && found.length === 0 ? labels.noProject(query.trim()) : ""}
      </p>
      {!loading && found.length > 0 && (
        <ul className="m-0 mt-6 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4 p-0">
          {found.map(({ id, name, description, chats, files, people = [], updatedAt }) => (
            <li
              key={id}
              className="relative flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 text-card-foreground hover:border-input hover:bg-muted/40"
            >
              <Heading className="wrap-anywhere m-0 font-semibold text-base">
                {/* The whole card is its button. */}
                {link(id, name, "after:absolute after:inset-0 after:rounded-xl")}
              </Heading>
              {description && (
                <p className="wrap-anywhere mt-1 mb-0 line-clamp-3 text-muted-foreground text-sm">
                  {description}
                </p>
              )}
              <div className="mt-auto flex items-end justify-between gap-4 pt-5 text-muted-foreground text-xs/5">
                <span className="min-w-0">
                  <span className="block">
                    {labels.chatCount(chats.length)}, {labels.fileCount(files.length)}
                  </span>
                  <RelativeTime value={updatedAt} className="block" />
                </span>
                {people.length > 1 && (
                  <AvatarGroup
                    label={labels.people}
                    people={people.map(({ name: who, src }) => ({ name: who, src }))}
                    max={4}
                    moreLabel={labels.morePeople}
                    size="xs"
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {away.length > 0 && !loading && (
        <Collapsible className="mt-10">
          <CollapsibleTrigger
            render={
              <Button variant="ghost" size="sm" className="group -ms-2 text-muted-foreground" />
            }
          >
            <ChevronRightIcon
              aria-hidden="true"
              className="group-aria-expanded:rotate-90 rtl:not-group-aria-expanded:-scale-x-100"
            />
            {labels.away(away.length)}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="m-0 mt-1 list-none divide-y divide-border p-0">
              {away.map((project) => (
                <li key={project.id} className="flex min-w-0 items-center gap-4 py-2 text-sm">
                  <span className="min-w-0 flex-1">
                    {link(project.id, project.name, "wrap-anywhere")}
                  </span>
                  <RelativeTime
                    value={project.updatedAt}
                    className="shrink-0 text-muted-foreground text-xs"
                  />
                  {onBringBack && (
                    <Button size="sm" variant="secondary" onClick={() => onBringBack(project)}>
                      {labels.bringBack}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </>
  );
}

interface WayProps {
  /** Without it, it is a button. */
  href: string | undefined;
  onOpen: () => void;
  className: string;
  children: ReactNode;
}

const wayClasses =
  "rounded-sm no-underline focus-visible:outline-hidden focus-visible:after:ring-(length:--glowyx-ring-width,3px) focus-visible:after:ring-ring focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/** Leads to another page of the section, by its address or by hand. */
export function Way({ href, onOpen, className, children }: WayProps) {
  if (href === undefined) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "cursor-(--glowyx-cursor-action,pointer) border-0 bg-transparent p-0 text-start",
          wayClasses,
          className,
        )}
      >
        {children}
      </button>
    );
  }
  return (
    <a
      href={href}
      onClick={(event) => {
        // Another key means a new tab or window, which is the browser's work.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen();
      }}
      className={cn(wayClasses, className)}
    >
      {children}
    </a>
  );
}

function Waiting({ label }: { label: string }) {
  return (
    <div>
      <p role="status" className="sr-only">
        {label}
      </p>
      <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4">
        {["one", "two", "three"].map((key) => (
          <div key={key} className="rounded-xl border border-border p-5">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-8 h-4 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
