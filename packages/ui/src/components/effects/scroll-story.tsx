"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  Children,
  createContext,
  type FocusEvent,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useRender } from "../../hooks/use-render.js";
import { useScrollProgress } from "../../hooks/use-scroll-progress.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { within } from "../../lib/effect-numbers.js";
import { findScroller, pageOf, placeInView } from "../../lib/scroll-range.js";
import { readingLine } from "../../lib/scroll-story-line.js";
import { scrollToElement } from "../../lib/scroll-to.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";

/** What stands beside the steps: the same for all, or drawn for the one that is read. */
export type ScrollStoryPicture = ReactNode | ((value: string, index: number) => ReactNode);

interface Story {
  value: string;
  values: readonly string[];
  beside: boolean;
  /** Whether each step shows a picture of its own. `null` until the browser has said how wide it is. */
  inline: boolean | null;
  picture: ScrollStoryPicture;
  stage: Ref<HTMLElement>;
  read: (value: string, event: Event) => void;
}
const StoryContext = createContext<Story | null>(null);

function useStory(part: string): Story {
  const story = useContext(StoryContext);
  if (!story) throw new Error(`${part} has to stand inside ScrollStory.`);
  return story;
}

const draw = (picture: ScrollStoryPicture, value: string, index: number) =>
  typeof picture === "function" ? picture(value, Math.max(0, index)) : picture;

interface Parts {
  picture: ScrollStoryPicture;
  values: string[];
}

/** The picture and the names of the steps, as far as they can be seen without drawing a component. */
function partsOf(children: ReactNode, found: Parts = { picture: null, values: [] }): Parts {
  Children.forEach(children, (child) => {
    const element = unwrapElement(child);
    if (!isValidElement<{ children?: ReactNode; value?: string }>(element)) return;
    const type = typeOf(element);
    const { props } = element;
    if (type === ScrollStoryStage) found.picture = props.children as ScrollStoryPicture;
    else if (type === ScrollStoryStep) found.values.push(String(props.value));
    else if (type === ScrollStorySteps || type === Fragment || typeof type === "string") {
      partsOf(props.children, found);
    }
  });
  return found;
}

/** What `onValueChange` hears besides. */
export interface ScrollStoryValueChangeDetails {
  /** `"focus"` when somebody came to a link in the step with the Tab key. */
  reason: "scroll" | "focus";
  event: Event;
}

export interface ScrollStoryOwnProps {
  /** The step that is read, when you hold it yourself. Another one scrolls there. */
  value?: string | undefined;
  /** The step that a server draws, before anybody knows where the page stands. Default: the first. */
  defaultValue?: string | undefined;
  /** Called when another step has reached the line. */
  onValueChange?: ((value: string, details: ScrollStoryValueChangeDetails) => void) | undefined;
  /** On which side the picture stands. Default `"end"`. */
  side?: "start" | "end" | undefined;
  /** Puts the picture beside the steps, or behind them at full width with the steps as cards. Default `"beside"`. */
  layout?: "beside" | "behind" | undefined;
  /**
   * What becomes of a picture beside the steps where there is no room for it: every step shows its own,
   * or the one stays at the top. Default `"inline"`.
   */
  narrow?: "inline" | "sticky" | undefined;
  /** How far down the view a step has to come to be the one that is read, from 0 to 1. Default `0.5`. */
  line?: number | undefined;
}

export type ScrollStoryProps = Omit<
  UseRenderComponentProps<"div">,
  "ref" | keyof ScrollStoryOwnProps
> &
  ScrollStoryOwnProps;

const stepMark = "[data-scroll-story-step]";

/** Steps of text that scroll past a picture. It stays, and changes with the step that is read. */
export const ScrollStory = forwardRef<HTMLElement, ScrollStoryProps>(function ScrollStory(
  {
    value: valueProp,
    defaultValue,
    onValueChange,
    side = "end",
    layout = "beside",
    narrow = "inline",
    line = 0.5,
    render,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLElement>(null);
  const { picture, values } = partsOf(children);
  const [value, setValue] = useControllableState<string, [ScrollStoryValueChangeDetails]>({
    value: valueProp,
    defaultValue: defaultValue ?? values[0] ?? "",
    onValueChange,
  });
  const [inline, setInline] = useState<boolean | null>(null);

  /** The step at the line. */
  const last = useRef<string | undefined>(undefined);
  /** What we have told and not got back yet, however long the owner takes. Any other value is an order. */
  const told = useRef<string[]>([]);
  /** What scrolls in place of the reader now. Meanwhile the steps between aren't visited. */
  const riding = useRef<unknown>(null);

  const steps = () => [...(root.current?.querySelectorAll<HTMLElement>(stepMark) ?? [])];
  const viewOf = () => {
    const element = root.current;
    const place = element && placeInView(element, findScroller(element, "y"), "y");
    return place && { ...place, box: findScroller(element, "y") ?? pageOf(element) };
  };

  const beside = layout !== "behind";
  const share = within(line, 0, 1, 0.5);
  /** How much of the view lies under a picture that stays above the steps, on a narrow screen. */
  const coverOf = (view: number, step: Element) => {
    const picture = stage.current;
    const [at, to] = [picture?.getBoundingClientRect(), step.getBoundingClientRect()];
    if (!beside || !picture || !at?.height || at.right <= to.left || at.left >= to.right) return 0;
    return Math.min(view, at.height + (Number.parseFloat(getComputedStyle(picture).top) || 0));
  };
  /** The last step whose top has passed the line, and the first until then. */
  const atLine = () => {
    const [seen, all] = [viewOf(), steps()];
    const [first] = all;
    if (!seen || !first) return undefined;
    const { view, offset, box } = seen;
    const cover = coverOf(view.size, first);
    const range = box.scrollHeight - box.clientHeight;
    const at = view.start + cover + readingLine(share, view.size - cover, offset, range);
    const passed = all.filter((step) => step.getBoundingClientRect().top <= at + 1);
    return (passed.at(-1) ?? first).dataset.value;
  };
  const tell = (next: string, details: ScrollStoryValueChangeDetails) => {
    last.current = next;
    // An owner who doesn't listen won't give it back.
    if (onValueChange || valueProp === undefined) told.current.push(next);
    setValue(next, details);
  };
  const land = (ride: unknown, arrived: boolean) => {
    // Another step was asked for on the way.
    if (riding.current !== ride) return;
    riding.current = null;
    if (arrived) last.current = atLine();
    // Somebody has stopped it, and reads what is there.
    else look();
  };

  const look = useStableCallback(() => {
    if (riding.current) return;
    const next = atLine();
    if (next === undefined || next === last.current) return;
    tell(next, { reason: "scroll", event: new Event("scroll") });
  });
  useScrollProgress(root, look);

  const measure = useStableCallback(() => {
    setInline(stage.current ? getComputedStyle(stage.current).display === "none" : false);
  });
  const width = useElementSize(root)?.width;
  // biome-ignore lint/correctness/useExhaustiveDependencies: these say when to look again
  useEffect(measure, [measure, width, layout, narrow]);

  const before = useRef(value);
  const follow = useStableCallback(() => {
    if (value === before.current) return;
    before.current = value;
    const ours = told.current.indexOf(value);
    told.current = ours < 0 ? [] : told.current.slice(ours + 1);
    if (ours >= 0) return;
    const step = steps().find(({ dataset }) => dataset.value === value);
    const seen = viewOf();
    if (!step || !seen) return;
    last.current = value;
    const { size } = seen.view;
    const cover = coverOf(size, step);
    const ride = scrollToElement(step, {
      within: seen.box,
      offset: cover + (size - cover) * share - 1,
    });
    riding.current = ride;
    void ride.then((arrived) => land(ride, arrived));
  });
  useEffect(follow);

  /** What had the focus when the window lost it. It gets it back with the window, wherever the page is. */
  const left = useRef<EventTarget | null>(null);
  const leave = useStableCallback(({ target }: FocusEvent) => {
    left.current = target === target.ownerDocument.activeElement ? target : null;
  });
  /** Somebody who comes by Tab reads the step they are in, wherever on the screen the browser puts it. */
  const read = useStableCallback((next: string, event: Event) => {
    if (next === value || event.target === left.current) return;
    riding.current = event;
    tell(next, { reason: "focus", event });
    // The browser scrolls to it first.
    requestAnimationFrame(() => requestAnimationFrame(() => land(event, true)));
  });

  // A picture inside a component of the caller's can't be copied, so it stays at the top.
  const copies = beside && narrow === "inline" && picture !== null;
  const story: Story = {
    value,
    values,
    picture,
    stage,
    read,
    beside,
    inline: copies ? inline : false,
  };
  const own: Record<string, unknown> = {
    "data-glowyx-scroll-story": "",
    "data-layout": layout,
    "data-side": side,
    "data-narrow": copies ? "inline" : "sticky",
    onBlur: leave,
    className: cn(
      "glowyx group/story @container relative block w-full min-w-0 wrap-break-word",
      className,
    ),
    children: (
      <StoryContext.Provider value={story}>
        {/* A container can't ask for its own width, so the columns are a box further in. */}
        <div
          className={cn("glowyx grid min-w-0 items-start", beside && "gap-x-12 @3xl:grid-cols-2")}
        >
          {children}
        </div>
      </StoryContext.Provider>
    ),
  };
  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, root],
    props: mergeProps<"div">(props, own),
  });
});

const surface =
  "box-border min-w-0 overflow-clip rounded-xl border border-border border-solid bg-card text-card-foreground";

export interface ScrollStoryStageProps
  extends Omit<UseRenderComponentProps<"div">, "ref" | "children"> {
  /** The picture: one for all steps, which may move by itself, or a function that draws it for a step. */
  children?: ScrollStoryPicture | undefined;
}

/** The side that stays. */
export const ScrollStoryStage = forwardRef<HTMLElement, ScrollStoryStageProps>(
  function ScrollStoryStage({ children, render, className, ...props }, forwardedRef) {
    const { value, values, stage, beside, inline } = useStory("ScrollStoryStage");
    const own: Record<string, unknown> = {
      "data-scroll-story-stage": "",
      className: cn(
        "glowyx sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] row-start-1 print:static",
        beside
          ? [
              surface,
              // At the top without a gap, in which the steps would come out again above it.
              "z-1 @3xl:z-0",
              "@3xl:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))_+_2rem)]",
              "group-data-[side=end]/story:@3xl:col-start-2",
              // Paper is narrow too, and by then the steps have no pictures of their own any more.
              inline === false
                ? "group-data-[narrow=inline]/story:not-print:@max-3xl:hidden"
                : "group-data-[narrow=inline]/story:@max-3xl:hidden",
            ]
          : "col-start-1 h-[calc(var(--glowyx-scroll-story-height,100svh)-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px)))] min-w-0 overflow-clip",
        className,
      ),
      // Not drawn twice once the browser has said which of the two is seen.
      children: inline ? null : draw(children, value, values.indexOf(value)),
    };
    return useRender({
      defaultTagName: "div",
      render,
      ref: [forwardedRef, stage],
      props: mergeProps<"div">(props, own),
    });
  },
);

export type ScrollStoryStepsProps = Omit<UseRenderComponentProps<"ol">, "ref">;

/** The steps, in the order in which they are read. */
export const ScrollStorySteps = forwardRef<HTMLElement, ScrollStoryStepsProps>(
  function ScrollStorySteps({ render, className, ...props }, forwardedRef) {
    const { beside } = useStory("ScrollStorySteps");
    const own: Record<string, unknown> = {
      "data-scroll-story-steps": "",
      // Safari takes a list without marks for no list.
      role: "list",
      className: cn(
        "glowyx relative m-0 box-border flex min-w-0 list-none flex-col gap-[var(--glowyx-scroll-story-gap,40svh)] p-0",
        beside
          ? "group-data-[narrow=inline]/story:@max-3xl:gap-16 @3xl:row-start-1 @3xl:py-8 group-data-[side=start]/story:@3xl:col-start-2 group-data-[narrow=sticky]/story:@max-3xl:pt-8"
          : "col-start-1 row-start-1 w-full max-w-md px-4 py-[calc(var(--glowyx-scroll-story-height,100svh)*0.4)] group-data-[side=start]/story:justify-self-end",
        className,
      ),
    };
    return useRender({
      defaultTagName: "ol",
      render,
      ref: forwardedRef,
      props: mergeProps<"ol">(props, own),
    });
  },
);

export interface ScrollStoryStepProps extends Omit<UseRenderComponentProps<"li">, "ref" | "value"> {
  /** Its name, once in the story. */
  value: string;
}

/** One step. */
export const ScrollStoryStep = forwardRef<HTMLElement, ScrollStoryStepProps>(
  function ScrollStoryStep({ value, render, className, children, ...props }, forwardedRef) {
    const story = useStory("ScrollStoryStep");
    const current = story.value === value;
    const { picture, inline } = story;
    const index = story.values.indexOf(value);
    // The same one while the story goes on, or each new step would draw the pictures of all.
    const copy = useMemo(
      () => inline !== false && draw(picture, value, index),
      [inline, picture, value, index],
    );
    const own: Record<string, unknown> = {
      "data-scroll-story-step": "",
      "data-value": value,
      "data-current": current ? "" : undefined,
      "aria-current": current ? "step" : undefined,
      onFocus: (event: FocusEvent) => {
        if (event.target.matches(":focus-visible")) story.read(value, event.nativeEvent);
      },
      className: cn(
        "glowyx relative box-border min-w-0 transition-colors duration-300 motion-reduce:transition-none",
        story.beside
          ? [
              "ps-6 text-muted-foreground data-current:text-foreground",
              // A thin line of light on the step that is read.
              "before:absolute before:inset-y-0 before:start-0 before:w-0.5 before:rounded-full before:bg-(--glow-1,oklch(0.58_0.22_265)) before:opacity-0 before:transition-opacity before:duration-300 before:content-[''] data-current:before:opacity-100 motion-reduce:before:transition-none forced-colors:before:bg-[Highlight]",
            ]
          : [surface, "p-6 shadow-lg"],
        className,
      ),
      children: (
        <>
          {children}
          {inline !== false && (
            <div data-scroll-story-picture="" className={cn("glowyx mt-6 @3xl:hidden", surface)}>
              {copy}
            </div>
          )}
        </>
      ),
    };
    return useRender({
      defaultTagName: "li",
      render,
      ref: forwardedRef,
      props: mergeProps<"li">(props, own),
    });
  },
);
