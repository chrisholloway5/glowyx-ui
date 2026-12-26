"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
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
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useElementSize } from "../../hooks/use-element-size.js";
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

const draw = (picture: ScrollStoryPicture, value: string, values: readonly string[]) =>
  typeof picture === "function" ? picture(value, Math.max(0, values.indexOf(value))) : picture;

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
  useRender.ComponentProps<"div">,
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

  /** The step at the line. A new value of ours is told once, however long it takes to come back. */
  const last = useRef<string | undefined>(undefined);
  const told = useRef(new Set<string>());
  /** While something else than the reader scrolls, those between aren't visited. */
  const riding = useRef(false);

  const steps = () => [...(root.current?.querySelectorAll<HTMLElement>(stepMark) ?? [])];
  const viewOf = () => {
    const element = root.current;
    const place = element && placeInView(element, findScroller(element, "y"), "y");
    return place && { ...place, box: findScroller(element, "y") ?? pageOf(element) };
  };

  const share = within(line, 0, 1, 0.5);
  /** The last step whose top has passed the line, and the first until then. */
  const atLine = () => {
    const seen = viewOf();
    if (!seen) return undefined;
    const { view, offset, box } = seen;
    const at =
      view.start + readingLine(share, view.size, offset, box.scrollHeight - box.clientHeight);
    const all = steps();
    const passed = all.filter((step) => step.getBoundingClientRect().top <= at + 1);
    return (passed.at(-1) ?? all[0])?.dataset.value;
  };
  const tell = (next: string, details: ScrollStoryValueChangeDetails) => {
    last.current = next;
    told.current.add(next);
    setValue(next, details);
  };
  const land = () => {
    riding.current = false;
    last.current = atLine();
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
    const ours = told.current.has(value);
    if (value === last.current) told.current.clear();
    if (ours) return;
    const step = steps().find(({ dataset }) => dataset.value === value);
    const seen = viewOf();
    if (!step || !seen) return;
    riding.current = true;
    last.current = value;
    void scrollToElement(step, {
      within: seen.box,
      offset: seen.view.size * share - 1,
    }).then(land);
  });
  useEffect(follow);

  /** Somebody who comes by Tab reads the step they are in, wherever on the screen the browser puts it. */
  const read = useStableCallback((next: string, event: Event) => {
    if (next === value) return;
    riding.current = true;
    tell(next, { reason: "focus", event });
    // The browser scrolls to it first.
    requestAnimationFrame(() => requestAnimationFrame(land));
  });

  const beside = layout !== "behind";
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
    className: cn("glowyx group/story @container relative block w-full min-w-0", className),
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
  extends Omit<useRender.ComponentProps<"div">, "ref" | "children"> {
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
        "glowyx sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] row-start-1",
        beside
          ? [
              surface,
              // At the top without a gap, in which the steps would come out again above it.
              "z-1 @3xl:z-0",
              "@3xl:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))_+_2rem)]",
              "group-data-[side=end]/story:@3xl:col-start-2",
              "group-data-[narrow=inline]/story:@max-3xl:hidden",
            ]
          : "col-start-1 h-[calc(var(--glowyx-scroll-story-height,100svh)-var(--glowyx-sticky-top,var(--glowyx-inset-top,0px)))] min-w-0 overflow-clip",
        className,
      ),
      // Not drawn twice once the browser has said which of the two is seen.
      children: inline ? null : draw(children, value, values),
    };
    return useRender({
      defaultTagName: "div",
      render,
      ref: [forwardedRef, stage],
      props: mergeProps<"div">(props, own),
    });
  },
);

export type ScrollStoryStepsProps = Omit<useRender.ComponentProps<"ol">, "ref">;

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

export interface ScrollStoryStepProps
  extends Omit<useRender.ComponentProps<"li">, "ref" | "value"> {
  /** Its name, once in the story. */
  value: string;
}

/** One step. */
export const ScrollStoryStep = forwardRef<HTMLElement, ScrollStoryStepProps>(
  function ScrollStoryStep({ value, render, className, children, ...props }, forwardedRef) {
    const story = useStory("ScrollStoryStep");
    const current = story.value === value;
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
          {story.inline !== false && (
            <div data-scroll-story-picture="" className={cn("glowyx mt-6 @3xl:hidden", surface)}>
              {draw(story.picture, value, story.values)}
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
