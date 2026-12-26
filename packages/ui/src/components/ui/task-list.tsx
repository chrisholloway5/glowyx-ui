"use client";

import { cn } from "cn";
import {
  CheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  ClockIcon,
  LockIcon,
  type LucideIcon,
  TriangleAlertIcon,
} from "lucide-react";
import {
  Children,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  useContext,
  useId,
  useMemo,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Badge, type BadgeProps } from "./badge.js";
import { LinkArea, LinkOverlay, type LinkOverlayProps } from "./link-overlay.js";

/** How far a part is. `waiting` is for somebody else, `blocked` for another part of the list. */
export type TaskListStatus = "todo" | "started" | "done" | "waiting" | "blocked" | "error";

/** The words of TaskList. */
export interface TaskListLabels extends Record<TaskListStatus, string> {
  /** What a TaskListSummary says. Default "3 of 7 parts done". */
  summary: (done: number, total: number) => string;
}

const words: TaskListLabels = {
  todo: "To do",
  started: "Started",
  done: "Done",
  waiting: "Waiting",
  blocked: "Not yet",
  error: "Problem",
  summary: (done, total) => `${done} of ${total} parts done`,
};

const looks: Record<TaskListStatus, { icon: LucideIcon; badge?: BadgeProps }> = {
  todo: { icon: CircleDashedIcon, badge: { variant: "outline" } },
  started: {
    icon: CircleDotIcon,
    badge: { variant: "outline", className: "border-primary/30 bg-primary/10 text-primary" },
  },
  // The quietest of all, so that the eye falls on what is left.
  done: { icon: CheckIcon },
  waiting: { icon: ClockIcon, badge: { variant: "secondary" } },
  blocked: {
    icon: LockIcon,
    badge: { variant: "outline", className: "border-dashed text-muted-foreground" },
  },
  error: { icon: TriangleAlertIcon, badge: { variant: "error" } },
};

/** From a server a state can be any word, such as one that it has only learnt since. */
const isKnown = (status: string): status is TaskListStatus => Object.hasOwn(looks, status);

export interface TaskListItemData {
  id: string;
  title: ReactNode;
  href?: string | undefined;
  hint?: ReactNode | undefined;
  status?: TaskListStatus | (string & {}) | undefined;
  reason?: ReactNode | undefined;
}

interface List {
  variant: "lines" | "cards";
  size: "sm" | "md";
  numbered: boolean;
  labels: TaskListLabels;
  done: number;
  total: number;
}
const ListContext = createContext<List>({
  variant: "lines",
  size: "md",
  numbered: false,
  labels: words,
  done: 0,
  total: 0,
});

const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

/** The children, out of their fragments and without what isn't there. */
const flatten = (children: ReactNode): ReactNode[] =>
  Children.toArray(children).flatMap((child) => {
    const element = unwrapElement(child);
    return isValidElement<{ children?: ReactNode }>(element) && element.type === Fragment
      ? flatten(element.props.children)
      : [child];
  });

const typeIn = (node: ReactNode): unknown => {
  const element = unwrapElement(node);
  return isValidElement(element) ? typeOf(element) : undefined;
};

/** The states of the parts written into some children, also those in groups. */
const statusesIn = (children: ReactNode): string[] =>
  flatten(children).flatMap((child) => {
    const element = unwrapElement(child);
    if (!isValidElement<{ status?: string; children?: ReactNode }>(element)) return [];
    return typeOf(element) === TaskListItem
      ? [element.props.status ?? "todo"]
      : statusesIn(element.props.children);
  });

export interface TaskListOwnProps {
  /** The parts, as data. Or write them as `TaskListItem`s, alone or in `TaskListGroup`s. */
  items?: readonly TaskListItemData[] | undefined;
  /** "lines" puts hairlines between the parts, "cards" each group on a surface. Default "lines". */
  variant?: "lines" | "cards" | undefined;
  /** Default "md". */
  size?: "sm" | "md" | undefined;
  /** Numbers the parts, through all groups. Default false: they can be done in any order. */
  numbered?: boolean | undefined;
  /** The words for the states and the summary. */
  labels?: Partial<TaskListLabels> | undefined;
}
export type TaskListProps = TaskListOwnProps & PartProps<"div">;

/**
 * The parts of something long, such as an application, each a link with its state. People do them in any
 * order and over several days.
 */
export const TaskList = forwardRef<HTMLElement, TaskListProps>(function TaskList(
  { items, variant = "lines", size = "md", numbered = false, labels, children, ...props },
  ref,
) {
  const parts = [
    ...flatten(children),
    ...(items ?? []).map(({ id, ...item }) => <TaskListItem key={`item-${id}`} {...item} />),
  ];

  // Parts that stand by themselves make a list. Groups bring their own.
  const blocks: ReactNode[] = [];
  let loose: ReactNode[] = [];
  const end = () => {
    if (loose.length > 0) blocks.push(<Rows key={`rows-${blocks.length}`}>{loose}</Rows>);
    loose = [];
  };
  for (const part of parts) {
    if (([TaskListGroup, TaskListSummary] as unknown[]).includes(typeIn(part))) {
      end();
      blocks.push(part);
    } else loose.push(part);
  }
  end();

  const statuses = statusesIn(parts);
  const done = statuses.filter((status) => status === "done").length;
  const total = statuses.length;
  const list = useMemo<List>(
    () => ({ variant, size, numbered, labels: { ...words, ...labels }, done, total }),
    [variant, size, numbered, labels, done, total],
  );

  return usePart(
    "div",
    "task-list",
    cn(
      "@container/task-list flex w-full min-w-0 flex-col text-foreground",
      size === "sm" ? "gap-5" : "gap-7",
      numbered && "[counter-reset:glowyx-task-list]",
    ),
    { ...props, children: <ListContext.Provider value={list}>{blocks}</ListContext.Provider> },
    ref,
    { "data-variant": variant, "data-size": size },
  );
});

function Rows({ labelledBy, children }: { labelledBy?: string | undefined; children: ReactNode }) {
  const { variant, numbered } = useContext(ListContext);
  const List = numbered ? "ol" : "ul";
  return (
    <List
      data-slot="task-list-rows"
      aria-labelledby={labelledBy}
      // Without marks Safari no longer calls it a list.
      role="list"
      className={cn(
        "m-0 list-none border-border p-0",
        variant === "cards"
          ? "overflow-clip rounded-(--glowyx-radius-card,calc(var(--radius)*1.25)) border bg-card text-card-foreground"
          : "border-y",
      )}
    >
      {children}
    </List>
  );
}

export interface TaskListGroupOwnProps {
  /** What its parts have in common, such as "About you". */
  heading: ReactNode;
  /** The level of the heading. Default 2. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}
export type TaskListGroupProps = TaskListGroupOwnProps & PartProps<"section">;

/** Some parts under a heading. Without parts there is no heading either. */
export const TaskListGroup = forwardRef<HTMLElement, TaskListGroupProps>(function TaskListGroup(
  { heading, headingLevel = 2, children, ...props },
  ref,
) {
  const { size } = useContext(ListContext);
  const id = useId();
  const Heading = `h${headingLevel}` as "h2";
  const rows = flatten(children);
  const group = usePart(
    "section",
    "task-list-group",
    "min-w-0",
    {
      ...props,
      children: (
        <>
          <Heading
            id={id}
            data-slot="task-list-heading"
            className={cn(
              "m-0 mb-3 font-semibold wrap-anywhere",
              size === "sm" ? "text-base/6" : "text-lg/7",
            )}
          >
            {heading}
          </Heading>
          <Rows labelledBy={id}>{rows}</Rows>
        </>
      ),
    },
    ref,
  );
  return rows.length > 0 ? group : null;
});

export interface TaskListItemOwnProps {
  /** What it is called, and the name of the link. */
  title: ReactNode;
  /** Where it leads. Without an address, and while it is blocked, it is text. */
  href?: string | undefined;
  /** A line about it, such as what people need for it. */
  hint?: ReactNode | undefined;
  /**
   * How far it is. "waiting" is for somebody else and "blocked" for another part. A word that isn't one
   * of these is shown as it is. Default "todo".
   */
  status?: TaskListStatus | (string & {}) | undefined;
  /** Says why a blocked part can't begin, or what is wrong with one that has a problem. */
  reason?: ReactNode | undefined;
  /** Your router's link, for the link in it. */
  render?: LinkOverlayProps["render"] | undefined;
}
export type TaskListItemProps = TaskListItemOwnProps &
  Omit<PartProps<"li">, keyof TaskListItemOwnProps | "children">;

/** One part. A press anywhere on it follows its link. */
export const TaskListItem = forwardRef<HTMLElement, TaskListItemProps>(function TaskListItem(
  { title, href, hint, status = "todo", reason, render, className, ...props },
  ref,
) {
  const { variant, size, numbered, labels } = useContext(ListContext);
  const id = useId();
  const leads = status !== "blocked" && (href !== undefined || render !== undefined);
  const texts = [
    { name: "hint", text: hint },
    { name: "reason", text: reason },
  ].filter(({ text }) => isThere(text));
  const titleClasses = cn(
    "font-medium wrap-anywhere",
    size === "sm" ? "text-sm/5" : "text-base/6",
    status === "blocked" && "text-muted-foreground",
  );
  return (
    <LinkArea
      ref={ref}
      render={<li />}
      data-slot="task-list-item"
      data-status={status}
      className={cn(
        "box-border flex min-h-12 min-w-0 border-border not-first:border-t flex-col items-start justify-between gap-x-6 gap-y-2 @min-[28rem]/task-list:flex-row",
        size === "sm" ? "py-3" : "py-4",
        variant === "cards" && (size === "sm" ? "px-4" : "px-5"),
        numbered && "[counter-increment:glowyx-task-list]",
        // The ring lies inside, or the next row and the edge of a card would cover it.
        "has-[[data-slot=link-overlay]:focus-visible]:outline-offset-[calc(-1*var(--glowyx-ring-width,3px))]",
        leads &&
          "before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:opacity-0 before:transition-opacity before:duration-150 hover:before:opacity-100 motion-reduce:before:transition-none forced-colors:before:hidden",
        // Without a surface the light fades out at both ends, as the words begin at the very edge.
        leads &&
          (variant === "cards"
            ? "before:bg-muted/60"
            : "before:bg-[linear-gradient(to_right,transparent,var(--muted)_20%,var(--muted)_80%,transparent)]"),
        className,
      )}
      {...(props as PartProps<"div">)}
    >
      <div data-slot="task-list-text" className="flex min-w-0 max-w-full gap-x-3">
        {numbered && (
          <span
            aria-hidden="true"
            data-slot="task-list-number"
            className={cn(
              "min-w-[2ch] shrink-0 text-muted-foreground tabular-nums before:content-[counter(glowyx-task-list)_'.']",
              size === "sm" ? "text-sm/5" : "text-base/6",
            )}
          />
        )}
        <div data-slot="task-list-words" className="min-w-0">
          {leads ? (
            <LinkOverlay
              variant="quiet"
              tone="default"
              href={href}
              render={render}
              // The state first, as it is why people go through the list.
              aria-describedby={[`${id}-status`, ...texts.map(({ name }) => `${id}-${name}`)].join(
                " ",
              )}
              className={titleClasses}
            >
              {title}
            </LinkOverlay>
          ) : (
            <span data-slot="task-list-title" className={titleClasses}>
              {title}
            </span>
          )}
          {texts.map(({ name, text }) => (
            <p
              key={name}
              id={`${id}-${name}`}
              data-slot={`task-list-${name}`}
              className={cn(
                "m-0 mt-0.5 wrap-anywhere",
                size === "sm" ? "text-[0.8125rem]/5" : "text-sm/5",
                name === "reason" && status === "error"
                  ? "text-destructive"
                  : "text-muted-foreground",
              )}
            >
              {text}
            </p>
          ))}
        </div>
      </div>
      <Status id={`${id}-status`} status={status} words={labels} />
    </LinkArea>
  );
});

/** A mark and a word, never a colour alone. */
function Status({ id, status, words }: { id: string; status: string; words: TaskListLabels }) {
  const { icon: Icon, badge } = isKnown(status)
    ? looks[status]
    : { icon: null, badge: { variant: "secondary" } as BadgeProps };
  const inside = (
    <>
      {Icon && <Icon aria-hidden="true" data-slot="task-list-mark" className="size-3 shrink-0" />}
      <span data-slot="task-list-word">{isKnown(status) ? words[status] : status}</span>
    </>
  );
  return badge ? (
    <Badge id={id} data-slot="task-list-status" {...badge}>
      {inside}
    </Badge>
  ) : (
    <span
      id={id}
      data-slot="task-list-status"
      // As high as a badge, so that the words of all states stand on one line with the titles.
      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap py-[3px] pe-2 text-muted-foreground text-xs"
    >
      {inside}
    </span>
  );
}

export interface TaskListSummaryOwnProps {
  /** How many parts are done, when the list can't count them. */
  done?: number | undefined;
  /** How many parts there are, when the list can't count them. */
  total?: number | undefined;
}
export type TaskListSummaryProps = TaskListSummaryOwnProps & Omit<PartProps<"div">, "children">;

/** How many parts are done, in words and as a thin bar. In a `TaskList` it counts by itself. */
export const TaskListSummary = forwardRef<HTMLElement, TaskListSummaryProps>(
  function TaskListSummary({ done: doneProp, total: totalProp, ...props }, ref) {
    const list = useContext(ListContext);
    const total = totalProp ?? list.total;
    const done = Math.min(Math.max(0, doneProp ?? list.done), Math.max(0, total));
    const summary = usePart(
      "div",
      "task-list-summary",
      "flex max-w-sm flex-col gap-2 text-muted-foreground text-sm/5",
      {
        ...props,
        children: (
          <>
            <span data-slot="task-list-count">
              <bdi>{list.labels.summary(done, total)}</bdi>
            </span>
            <span
              aria-hidden="true"
              data-slot="task-list-bar"
              className="block h-1 overflow-hidden rounded-full bg-muted forced-colors:border"
            >
              <span
                data-slot="task-list-bar-fill"
                className="block h-full rounded-full bg-primary [print-color-adjust:exact] forced-colors:bg-[Highlight]"
                style={{ width: `${(done / total) * 100}%` }}
              />
            </span>
          </>
        ),
      },
      ref,
    );
    return total > 0 ? summary : null;
  },
);
