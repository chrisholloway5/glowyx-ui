"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEventHandler,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useResizeObserver } from "../../hooks/use-resize-observer.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { orgChartCss } from "../../lib/org-chart-lines.js";
import { type OrgChartPerson, readOrgChart } from "../../lib/org-chart-people.js";
import { safeUrl } from "../../lib/safe-url.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import type { TreeNode } from "../../lib/tree-data.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { ScrollBox } from "./scroll-box.js";

type Size = "sm" | "md" | "lg";

/** All words that an Org Chart writes. */
export interface OrgChartLabels {
  /** Names the button that opens a team. Default `"6 under Ana Silva"`. */
  team: (name: string, count: number) => string;
  /** In a chart without anybody. Default `"Nobody here yet"`. */
  empty: string;
}

/** What the function that draws a card is told beside its node. */
export interface OrgChartNodeState {
  /** Whether the team below is shown. Always false for somebody without one. */
  isOpen: boolean;
  /** Whether it is the one that `focusId` names. */
  isFocused: boolean;
  /** 1 at the top. */
  level: number;
  /** How many there are below, at all levels. */
  count: number;
}

export interface OrgChartOwnProps<Node = TreeNode> {
  /** What the chart shows, for screen readers: `"Company"`. */
  label: string;
  /** Those at the top, each with its `children`, or with `getParentId` everybody in one list. */
  nodes: readonly Node[];
  /** No two may have the same id. Default: `node.id`. */
  getId?: ((node: Node) => string | number) | undefined;
  /** Default: `node.children`. */
  getChildren?: ((node: Node) => readonly Node[] | undefined) | undefined;
  /** The id of the one above, for a list as a database gives it. Without one, somebody stands at the top. */
  getParentId?: ((node: Node) => string | number | null | undefined) | undefined;
  /** The name. Default: `node.label`. */
  getLabel?: ((node: Node) => string) | undefined;
  /** Draws a card. Default: an `OrgChartNode` with the name. */
  children?: ((node: Node, state: OrgChartNodeState) => ReactNode) | undefined;
  /**
   * `chart` puts teams side by side below the one who leads them, `list` stands everybody below each
   * other. `auto` is a list in a box narrower than 48rem. On paper it is always a list. Default `"auto"`.
   */
  layout?: "auto" | "chart" | "list" | undefined;
  /** How many levels are open at first, also when the people come later than the chart. Default `2`. */
  defaultOpenDepth?: number | undefined;
  /** The ids of those whose team is shown. */
  expanded?: readonly string[] | undefined;
  /** The ids of those whose team is shown at first, or `true` for all. Wins over `defaultOpenDepth`. */
  defaultExpanded?: readonly string[] | true | undefined;
  /** Called when a team is opened or closed, and when `focusId` opens the way to somebody. */
  onExpandedChange?: ((expanded: string[]) => void) | undefined;
  /** Somebody to show: opens all teams above, scrolls there and marks the way down to them. */
  focusId?: string | null | undefined;
  /** Stands people without a team below each other, where they would make a chart very wide. Default `true`. */
  stackLeaves?: boolean | undefined;
  /** The corners of the lines. Default `"round"`. */
  lines?: "round" | "square" | undefined;
  /** Cards of 11, 13.75 or 16rem. Default `"md"`. */
  size?: Size | undefined;
  /** The words, for another language. */
  labels?: Partial<OrgChartLabels> | undefined;
}

export type OrgChartProps<Node = TreeNode> = OrgChartOwnProps<Node> &
  Omit<PartProps<"div">, keyof OrgChartOwnProps>;

const defaultLabels: OrgChartLabels = {
  team: (name, count) => `${count} under ${name}`,
  empty: "Nobody here yet",
};

/** The width of a card, and how far below its top a line from the side meets it. */
const chartSizes: Record<Size, string> = {
  sm: "[--glowyx-org-chart-wide:var(--glowyx-org-chart-card,11rem)] [--glowyx-org-chart-elbow:1.25rem]",
  md: "[--glowyx-org-chart-wide:var(--glowyx-org-chart-card,13.75rem)] [--glowyx-org-chart-elbow:1.75rem]",
  lg: "[--glowyx-org-chart-wide:var(--glowyx-org-chart-card,16rem)] [--glowyx-org-chart-elbow:2.125rem]",
};

interface Shown {
  name: string;
  size: Size;
  /** Whether the button of a team lies on the lower edge. */
  leads: boolean;
  isFocused: boolean;
  isOnWay: boolean;
}

const NodeContext = createContext<Shown | null>(null);

interface CardProps extends Omit<Shown, "leads"> {
  person: OrgChartPerson<TreeNode>;
  isOpen: boolean;
  place: Place;
  layout: string;
  draw: ((node: TreeNode, state: OrgChartNodeState) => ReactNode) | undefined;
  toggle: (id: string, button: HTMLElement) => void;
  /** Names the button. */
  team: string;
}

/** Kept while nothing of its own changes: opening one team must not draw a thousand cards. */
const Card = memo(function Card({
  person,
  isOpen,
  place,
  layout,
  draw,
  toggle,
  team,
  name,
  size,
  isFocused,
  isOnWay,
}: CardProps) {
  const { id, node, level, count, people } = person;
  const leads = people.length > 0;
  const shown = useMemo(
    () => ({ name, size, leads, isFocused, isOnWay }),
    [name, size, leads, isFocused, isOnWay],
  );
  return (
    <div
      data-slot="org-chart-card"
      data-layout={layout}
      data-in={place}
      data-org-id={id}
      className="relative w-full min-w-40 max-w-96 scroll-m-4"
    >
      <NodeContext.Provider value={shown}>
        {draw ? draw(node, { isOpen, isFocused, level, count }) : <OrgChartNode />}
      </NodeContext.Provider>
      {leads && (
        <button
          type="button"
          data-slot="org-chart-toggle"
          data-layout={layout}
          data-kind={isStack(person) ? "stack" : "row"}
          aria-expanded={isOpen}
          aria-label={team}
          onClick={(event) => toggle(id, event.currentTarget)}
          className={cn(
            "absolute start-2 -bottom-3 z-1 flex h-6 w-fit min-w-6 cursor-(--glowyx-cursor-action,pointer) items-center justify-center gap-0.5 rounded-full border border-input bg-card px-1.5 font-medium text-foreground text-xs tabular-nums transition-colors duration-150 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none",
            isOnWay && isOpen && "border-primary forced-colors:border-[Highlight]",
          )}
        >
          <span>{count}</span>
          <ChevronDownIcon
            data-slot="org-chart-toggle-arrow"
            aria-hidden="true"
            className={cn(
              "size-3 shrink-0 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none",
              isOpen && "rotate-180",
            )}
          />
        </button>
      )}
    </div>
  );
});

/** Where somebody stands: at the top, below each other, side by side, or in the one column of a row. */
type Place = "top" | "stack" | "row" | "side";

const isLeaf = (person: OrgChartPerson<unknown>) => person.people.length === 0;
/** Whether a team is a plain column below the card also in a chart. */
const isStack = (person: OrgChartPerson<unknown>) => person.stacked === person.people.length;

interface ChartContextValue {
  open: ReadonlySet<string>;
  /** Everybody from the top down to the one in focus. */
  way: ReadonlySet<string>;
  focusId: string | null | undefined;
  size: Size;
  layout: string;
  draw: CardProps["draw"];
  toggle: CardProps["toggle"];
  team: OrgChartLabels["team"];
}

function Team({
  people,
  stacked,
  level,
  chart,
}: {
  people: readonly OrgChartPerson<TreeNode>[];
  /** How many of them, from the first on, stand below each other. */
  stacked: number;
  level: number;
  chart: ChartContextValue;
}) {
  const { open, way, focusId, layout } = chart;
  const isTop = level === 1;
  const last = people.length - 1;
  const kind = isTop ? "top" : stacked === people.length ? "stack" : "row";
  const on = people.findIndex(({ id }) => way.has(id));
  return (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets.
      role="list"
      data-slot="org-chart-list"
      data-layout={layout}
      data-kind={kind}
      data-way={
        isTop || on < 0
          ? undefined
          : on < stacked
            ? "side"
            : last === 0
              ? "only"
              : on === 0
                ? "first"
                : on === last
                  ? "last"
                  : "between"
      }
      className={cn(
        "m-0 list-none p-0 before:pointer-events-none before:absolute before:border-0 before:border-solid after:pointer-events-none after:absolute after:border-0 after:border-solid",
        isTop && "flex flex-col gap-6",
      )}
      style={
        {
          // Each level has an anchor of its own, or a line would lead to somebody further down.
          "--glowyx-org-chart-to": `--glowyx-org-chart-${level}`,
          gridTemplateRows: kind === "row" && stacked ? `repeat(${stacked}, auto) 1fr` : undefined,
        } as CSSProperties
      }
    >
      {people.map((person, at) => {
        const { id, label } = person;
        const isOpen = open.has(id) && !isLeaf(person);
        const place: Place = kind === "row" && at < stacked ? "side" : kind;
        return (
          <li
            key={id}
            data-slot="org-chart-item"
            data-layout={layout}
            data-in={place}
            data-first={at === 0 ? "" : undefined}
            data-last={at === last ? "" : undefined}
            // The last one of the column beside the teams.
            data-end={place === "side" && at === stacked - 1 ? "" : undefined}
            data-closed={!isOpen && !isLeaf(person) ? "" : undefined}
            data-way={at === on ? "on" : at < on ? "past" : undefined}
            aria-current={id === focusId ? "true" : undefined}
            className="relative min-w-0 before:pointer-events-none before:absolute before:border-0 before:border-solid after:pointer-events-none after:absolute after:border-0 after:border-solid"
          >
            <Card
              person={person}
              isOpen={isOpen}
              place={place}
              layout={layout}
              draw={chart.draw}
              toggle={chart.toggle}
              team={chart.team(label, person.count)}
              name={label}
              size={chart.size}
              isFocused={id === focusId}
              isOnWay={at === on}
            />
            {isOpen && (
              <Team
                people={person.people}
                stacked={person.stacked}
                level={level + 1}
                chart={chart}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

const nobody: readonly string[] = [];

const Root = forwardRef<HTMLElement, OrgChartProps>(function OrgChart(
  {
    label,
    nodes,
    getId,
    getChildren,
    getParentId,
    getLabel,
    children,
    layout = "auto",
    defaultOpenDepth = 2,
    expanded,
    defaultExpanded,
    onExpandedChange,
    focusId,
    stackLeaves = true,
    lines = "round",
    size = "md",
    labels,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { top, all } = useMemo(
    () => readOrgChart(nodes, { getId, getChildren, getParentId, getLabel, stackLeaves }),
    [nodes, getId, getChildren, getParentId, getLabel, stackLeaves],
  );

  /** From the one in focus up to the top. */
  const way = useMemo(() => {
    const ids: string[] = [];
    let at = focusId == null ? undefined : all.get(focusId);
    while (at) {
      ids.push(at.id);
      at = at.parent === null ? undefined : all.get(at.parent);
    }
    return ids;
  }, [all, focusId]);

  const firstOpen = () => {
    const ids = Array.isArray(defaultExpanded)
      ? defaultExpanded
      : [...all.values()]
          .filter(
            (person) =>
              !isLeaf(person) && (defaultExpanded === true || person.level < defaultOpenDepth),
          )
          .map(({ id }) => id);
    return [...new Set([...ids, ...way.slice(1)])];
  };
  // A chart is often there before its people are, and which are open at first is known with them.
  const [first, setFirst] = useState<readonly string[]>();
  if (!first && all.size > 0) setFirst(firstOpen());
  const [chosen, setOpen] = useControllableState<readonly string[] | undefined>({
    name: "expanded",
    value: expanded,
    defaultValue: undefined,
    onValueChange: (ids = []) => onExpandedChange?.([...ids]),
  });
  const open = chosen ?? first ?? nobody;

  // ---- The one in focus: the way there is opened first, and with the next drawing it can be scrolled to.

  const target = way[0];
  const wanted = useRef<string | undefined>(undefined);
  const known = useRef(target);
  const openWay = useStableCallback(() => {
    const above = way.slice(1);
    if (above.some((id) => !open.includes(id))) setOpen([...new Set([...open, ...above])]);
  });
  useIsomorphicLayoutEffect(() => {
    // The first one is where the box begins, and a page that opens isn't scrolled.
    if (target !== known.current) wanted.current = target;
    known.current = target;
    if (target !== undefined) openWay();
  }, [target, openWay]);
  useIsomorphicLayoutEffect(() => {
    if (wanted.current === undefined) return;
    const cards = root.current?.querySelectorAll<HTMLElement>("[data-slot=org-chart-card]") ?? [];
    const card = [...cards].find((each) => each.dataset.orgId === wanted.current);
    if (!card) return;
    wanted.current = undefined;
    card.scrollIntoView?.({
      block: "nearest",
      inline: "center",
      behavior: reduced ? "instant" : "smooth",
    });
  });

  // ---- A team that opens makes the chart wider. The button that was pressed stays under the pointer.

  const pressed = useRef<{ button: HTMLElement; left: number } | null>(null);
  const toggle = useStableCallback((id: string, button: HTMLElement) => {
    pressed.current = { button, left: button.getBoundingClientRect().left };
    setOpen(open.includes(id) ? open.filter((each) => each !== id) : [...open, id]);
  });
  useIsomorphicLayoutEffect(() => {
    const was = pressed.current;
    pressed.current = null;
    if (!was?.button.isConnected) return;
    const moved = was.button.getBoundingClientRect().left - was.left;
    was.button.closest("[data-slot=scroll-box]")?.scrollBy?.({ left: moved, behavior: "instant" });
  }, [open]);

  // ---- A list that becomes a chart, as when a phone is turned, is all at once wider than its box.

  const wasChart = useRef(false);
  useResizeObserver(root, ({ width }) => {
    const list = root.current?.querySelector("[data-slot=org-chart-list]");
    const box = list?.closest("[data-slot=scroll-box]");
    const isChart = width > 0 && !!list && getComputedStyle(list).flexDirection === "row";
    if (isChart && !wasChart.current && box) {
      const card =
        list.querySelector("[data-slot=org-chart-card]:focus-within") ??
        list.querySelector("[aria-current]>[data-slot=org-chart-card]") ??
        list.querySelector("[data-slot=org-chart-card]");
      const [outer, inner] = [box, card ?? box].map((each) => each.getBoundingClientRect());
      if (outer && inner && (inner.left < outer.left || inner.right > outer.right)) {
        const left = (inner.left + inner.right - outer.left - outer.right) / 2;
        box.scrollBy?.({ left, behavior: "instant" });
      }
    }
    wasChart.current = isChart;
  });

  const chart: ChartContextValue = {
    open: useMemo(() => new Set(open), [open]),
    way: useMemo(() => new Set(way), [way]),
    focusId: target,
    size,
    layout,
    draw: children,
    toggle,
    team: words.team,
  };

  return usePart(
    "div",
    "org-chart",
    cn(
      "relative min-w-0 max-w-full text-foreground",
      // A container has no width of its own, so it takes all there is.
      layout === "auto" && "@container w-full",
      "[--glowyx-org-chart-ink:--theme(--color-input)] [--glowyx-org-chart-way:--theme(--color-primary)] forced-colors:[--glowyx-org-chart-ink:CanvasText] forced-colors:[--glowyx-org-chart-way:Highlight]",
      chartSizes[size],
      lines === "square" && "[--glowyx-org-chart-corner:0px]",
    ),
    {
      ...props,
      children: (
        <>
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-org-chart", precedence: "default" }}>{orgChartCss}</style>
          {top.length > 0 ? (
            <ScrollBox
              label={label}
              role="group"
              reveal={
                target === undefined
                  ? "[data-in=top][data-slot=org-chart-card]"
                  : "[aria-current]>[data-slot=org-chart-card]"
              }
              // Room for a focus ring at its edge, and for the button on the lowest card.
              className="p-1 pb-4"
            >
              <Team people={top} stacked={0} level={1} chart={chart} />
            </ScrollBox>
          ) : (
            <p data-slot="org-chart-empty" className="m-0 py-6 text-muted-foreground text-sm">
              {words.empty}
            </p>
          )}
        </>
      ),
    },
    useMergedRefs<HTMLElement>(root, ref),
    { "data-layout": layout, "data-size": size },
  );
});

/**
 * People and their teams as a tree of cards. A team opens below the one who leads it, and on a narrow
 * screen the tree becomes a list whose lines say the same.
 */
export const OrgChart = Root as unknown as <Node = TreeNode>(
  props: OrgChartProps<Node> & RefAttributes<HTMLElement>,
) => ReactElement;

export interface OrgChartNodeOwnProps {
  /** Default: the label of the node. */
  name?: string | undefined;
  /** Under the name: what somebody does, or where. */
  description?: ReactNode | undefined;
  /** The address of a picture. Without one, or until it is there, the initials stand in its place. */
  src?: string | undefined;
  /** Something else in the picture's place, such as an icon for a team. `null` for nothing. */
  media?: ReactNode | undefined;
  /** A line below, such as `"Also reports to Ben Ito"`. */
  note?: ReactNode | undefined;
  /** A coloured bar at the start of the card, for the team it belongs to. */
  tone?: Tone | undefined;
  /** A place that nobody has yet: the card has a dashed edge. Default `false`. */
  vacant?: boolean | undefined;
  /** Makes the whole card a link. An address that would run a script stays text. */
  href?: string | undefined;
  /** Your router's link, for a card with an `href`. */
  linkRender?: ReactElement | undefined;
  /** Makes the whole card a button, or runs before the link. */
  onClick?: MouseEventHandler<HTMLElement> | undefined;
}

export type OrgChartNodeProps = OrgChartNodeOwnProps &
  Omit<PartProps<"div">, keyof OrgChartNodeOwnProps | "children">;

const nodeSizes: Record<
  Size,
  { card: string; name: string; text: string; avatar: "xs" | "sm" | "md" }
> = {
  sm: {
    card: "gap-2 p-2",
    name: "text-xs leading-4",
    text: "text-[0.6875rem] leading-4",
    avatar: "xs",
  },
  md: { card: "gap-2.5 p-3", name: "text-sm leading-5", text: "text-xs leading-4", avatar: "sm" },
  lg: { card: "gap-3 p-3.5", name: "text-base leading-6", text: "text-sm leading-5", avatar: "md" },
};

/** The card of somebody in an `OrgChart`. */
export const OrgChartNode = forwardRef<HTMLElement, OrgChartNodeProps>(function OrgChartNode(
  {
    name: ownName,
    description,
    src,
    media,
    note,
    tone,
    vacant = false,
    href: address,
    linkRender,
    onClick,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const shown = useContext(NodeContext);
  const name = ownName ?? shown?.name ?? "";
  const { size = "md", leads = false, isFocused = false, isOnWay = false } = shown ?? {};
  const look = nodeSizes[size];
  const href = safeUrl(address)?.href;
  const press = href !== undefined || onClick !== undefined;
  const title = usePart(
    // Whichever is pressed, its surface is the whole card.
    (href === undefined ? "button" : "a") as "a",
    "org-chart-node-press",
    "m-0 border-0 bg-transparent p-0 text-start font-[inherit] text-[length:inherit] text-inherit leading-[inherit] no-underline wrap-anywhere after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] focus-visible:outline-hidden cursor-(--glowyx-cursor-action,pointer)",
    { onClick, children: name, render: href === undefined ? undefined : linkRender },
    null,
    href === undefined ? { type: "button" } : { href },
  );
  return usePart(
    "div",
    "org-chart-node",
    cn(
      "relative flex min-w-0 items-start rounded-lg border-(length:--glowyx-line,1px) border-border bg-card text-start text-card-foreground shadow-foreground/6 shadow-xs",
      look.card,
      leads && "pb-4",
      tone && [
        toneRing[tone],
        "before:absolute before:inset-y-2.5 before:start-0 before:w-[3px] before:rounded-e-full before:bg-(--glowyx-tone) before:content-[''] before:[print-color-adjust:exact] forced-colors:before:bg-[CanvasText]",
      ],
      vacant && "border-input border-dashed bg-transparent shadow-none",
      isOnWay && "border-primary/50 forced-colors:border-[Highlight]",
      isFocused &&
        "border-primary bg-[color-mix(in_oklab,--theme(--color-primary)_calc(8%_+_6%_*_var(--glow-dark,0)),--theme(--color-card))] shadow-[0_0_0_1px_var(--glowyx-org-chart-way)]",
      press &&
        "transition-[border-color,background-color] duration-150 hover:border-primary/50 focus-within:has-[[data-slot=org-chart-node-press]:focus-visible]:ring-(length:--glowyx-ring-width,3px) focus-within:has-[[data-slot=org-chart-node-press]:focus-visible]:ring-ring motion-reduce:transition-none",
    ),
    {
      ...props,
      children: (
        <>
          {media === undefined ? (
            <Avatar size={look.avatar} aria-hidden="true">
              {src && !vacant && <AvatarImage src={src} alt="" />}
              <AvatarFallback>{vacant ? "" : initialsOf(name)}</AvatarFallback>
            </Avatar>
          ) : (
            media
          )}
          <div data-slot="org-chart-node-text" className="min-w-0 flex-1 self-center">
            <p
              data-slot="org-chart-node-name"
              className={cn("m-0 font-medium wrap-anywhere", look.name)}
            >
              <bdi>{press ? title : name}</bdi>
            </p>
            {description != null && description !== "" && (
              <p
                data-slot="org-chart-node-description"
                className={cn("m-0 text-muted-foreground wrap-anywhere", look.text)}
              >
                {description}
              </p>
            )}
            {note != null && note !== "" && (
              <p
                data-slot="org-chart-node-note"
                className={cn(
                  "mt-1.5 mb-0 border-input border-t border-dashed pt-1.5 text-muted-foreground wrap-anywhere",
                  look.text,
                )}
              >
                {note}
              </p>
            )}
          </div>
        </>
      ),
    },
    ref,
    {
      "data-tone": tone,
      "data-vacant": vacant ? "" : undefined,
      "data-focused": isFocused ? "" : undefined,
    },
  );
});
