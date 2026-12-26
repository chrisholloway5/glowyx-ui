"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  memo,
  type ReactNode,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useSmoothText } from "../../hooks/use-smooth-text.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { completeMarkdown, splitMarkdownBlocks } from "../../lib/complete-markdown.js";

type CaretLook = "block" | "line" | "dot";

/** What is told about a piece of Markdown. */
export interface StreamingTextBlock {
  /** Its place in the text, from 0. */
  index: number;
  /** Whether it is done. The last one isn't while the text still grows. */
  settled: boolean;
}

export interface StreamingTextOwnProps {
  /** All of the text so far. */
  text: string;
  /** Whether more is to come. Default `false`. */
  streaming?: boolean | undefined;
  /** Lets what arrives in lumps appear at an even pace. Default `true`. */
  smooth?: boolean | undefined;
  /** The sign behind the last word while the text grows. `false` for none. Default `"dot"`. */
  caret?: CaretLook | false | undefined;
  /** Lets new letters fade in, in browsers that can. Default `false`. */
  fade?: boolean | undefined;
  /**
   * Draws a piece of Markdown with the engine of your choice. It gets one block at a time, with nothing
   * left open, and a block that is done isn't drawn again. Without it the text is plain paragraphs.
   */
  renderMarkdown?: ((markdown: string, block: StreamingTextBlock) => ReactNode) | undefined;
  /** `false` hands `renderMarkdown` the whole text at once, each time it grows. Default `true`. */
  split?: boolean | undefined;
}

export type StreamingTextProps = StreamingTextOwnProps &
  Omit<PartProps<"div">, keyof StreamingTextOwnProps | "children">;

/**
 * The caret is drawn behind the element that has this mark, so that it stands in the line and wraps with
 * it, takes no room in the text and isn't copied. In Markdown that element is the engine's.
 */
const MARK = "data-glowyx-caret";

const caretBase = [
  "[&_[data-glowyx-caret]]:after:inline-block [&_[data-glowyx-caret]]:after:animate-pulse [&_[data-glowyx-caret]]:after:motion-reduce:animate-none",
  "[&_[data-glowyx-caret]]:after:forced-colors:bg-[CanvasText] [&_[data-glowyx-caret]]:after:print:hidden",
].join(" ");

const caretLooks: Record<CaretLook, string> = {
  dot: "[&_[data-glowyx-caret]]:after:ms-[0.3em] [&_[data-glowyx-caret]]:after:size-[0.5em] [&_[data-glowyx-caret]]:after:rounded-full [&_[data-glowyx-caret]]:after:bg-(--glowyx-streaming-text-caret-fill,--theme(--color-primary)) [&_[data-glowyx-caret]]:after:shadow-[0_0_calc(var(--glow-dark,0)*0.6em)_var(--glowyx-streaming-text-caret-fill,--theme(--color-primary))]",
  line: "[&_[data-glowyx-caret]]:after:ms-px [&_[data-glowyx-caret]]:after:h-[1.1em] [&_[data-glowyx-caret]]:after:w-0.5 [&_[data-glowyx-caret]]:after:bg-(--glowyx-streaming-text-caret-fill,--theme(--color-primary)) [&_[data-glowyx-caret]]:after:align-text-bottom",
  block:
    "[&_[data-glowyx-caret]]:after:ms-px [&_[data-glowyx-caret]]:after:h-[1.1em] [&_[data-glowyx-caret]]:after:w-[0.55em] [&_[data-glowyx-caret]]:after:bg-current [&_[data-glowyx-caret]]:after:align-text-bottom",
};

export interface StreamingTextCaretOwnProps {
  /** Default `"dot"`. */
  variant?: CaretLook | undefined;
}

export type StreamingTextCaretProps = StreamingTextCaretOwnProps &
  Omit<ComponentPropsWithoutRef<"span">, "children">;

/** The caret alone, for text that you draw yourself. Put it right behind the last word. */
export const StreamingTextCaret = forwardRef<HTMLSpanElement, StreamingTextCaretProps>(
  function StreamingTextCaret({ variant = "dot", className, ...props }, ref) {
    return (
      <span
        ref={ref}
        aria-hidden="true"
        data-slot="streaming-text-caret"
        data-variant={variant}
        className={cn(caretBase, caretLooks[variant], className)}
        {...props}
      >
        <span data-glowyx-caret="" data-slot="streaming-text-caret-place" />
      </span>
    );
  },
);

/** What is drawn before its first word has come: a point in a list has its dot. */
const starts = "li,blockquote,h1,h2,h3,h4,h5,h6";

/** The element that holds the last words of all, or the one that waits for them. */
function lastWordsIn(element: Element): Element | null {
  for (let node = element.lastChild; node; node = node.previousSibling) {
    if (node.nodeType === Node.TEXT_NODE && /\S/.test(node.nodeValue ?? "")) return element;
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const child = node as Element;
    const found = lastWordsIn(child) ?? (child.matches(starts) ? child : null);
    if (found) return found;
  }
  return null;
}

/** Elements within a line. Behind them and not in them, the caret isn't underlined, bold or in code. */
const within =
  "a,abbr,b,bdi,bdo,cite,code,data,del,dfn,em,font,i,ins,kbd,label,mark,q,s,samp,small,span,strong,sub,sup,time,u,var";

/** The element to put the caret behind. None in a block of code, whose own lines show that it grows. */
function endOf(root: Element): Element | null {
  let element = lastWordsIn(root);
  if (!element) return null;
  const box = element.closest("pre,button");
  if (box && box !== root && root.contains(box)) return null;
  // The words were those of a header, and the code below it is still empty.
  const code = [...root.querySelectorAll("pre")].pop();
  if (code && element.compareDocumentPosition(code) & Node.DOCUMENT_POSITION_FOLLOWING) return null;
  while (element !== root && element.parentElement && element.matches(within)) {
    element = element.parentElement;
  }
  return element === root ? null : element;
}

/** Tells of each change of what is drawn, before it is painted: an engine may draw later than we do. */
function useChanges(
  root: RefObject<HTMLElement | null>,
  active: boolean,
  start: (root: HTMLElement) => { look: () => void; stop?: () => void },
) {
  const begin = useStableCallback(start);
  const finish = useRef<() => void>(undefined);
  useIsomorphicLayoutEffect(() => {
    if (!active || !root.current) return;
    const { look, stop } = begin(root.current);
    look();
    const changes = new MutationObserver(look);
    changes.observe(root.current, { childList: true, characterData: true, subtree: true });
    finish.current = () => {
      if (changes.takeRecords().length > 0) look();
      changes.disconnect();
      stop?.();
    };
  }, [active, begin, root]);
  // Not in the clean-up above, which runs before the last words of all are written.
  useEffect(() => {
    if (active) return finish.current;
  }, [active]);
}

/** Keeps the mark on the element that holds the last words. */
function followEnd(root: HTMLElement) {
  let marked: Element | null = null;
  const move = (next: Element | null) => {
    if (next === marked) return;
    marked?.removeAttribute(MARK);
    next?.setAttribute(MARK, "");
    marked = next;
  };
  return { look: () => move(endOf(root)), stop: () => move(null) };
}

/** How long new letters take, in milliseconds, and in how many steps. */
const FADE = 200;
const fadeSteps = [
  "[&_::highlight(glowyx-fade-0)]:[color:color-mix(in_oklab,var(--glowyx-fade)_40%,transparent)]",
  "[&_::highlight(glowyx-fade-1)]:[color:color-mix(in_oklab,var(--glowyx-fade)_55%,transparent)]",
  "[&_::highlight(glowyx-fade-2)]:[color:color-mix(in_oklab,var(--glowyx-fade)_70%,transparent)]",
  "[&_::highlight(glowyx-fade-3)]:[color:color-mix(in_oklab,var(--glowyx-fade)_85%,transparent)]",
];
/** The colour of the words themselves. In Chrome `currentColor` is black in a highlight. */
const FADE_COLOR = "--glowyx-fade";

type Registry = Map<string, Set<StaticRange>>;

/** Whether a highlight in it gets the colour that the element was given. If not, it would be black. */
function canFade(element: Element): boolean {
  const { color } = getComputedStyle(element, "::highlight(glowyx-fade-0)");
  // Only one that is half transparent has a slash.
  return color.includes("/");
}

/**
 * Lets new letters fade in by highlights, which colour a range of text without an element round it. So
 * it works with what any engine draws, and a selection stays.
 */
function fadeNew(root: HTMLElement) {
  const highlights =
    typeof Highlight === "function" && typeof CSS !== "undefined"
      ? (CSS.highlights as unknown as Registry | undefined)
      : undefined;
  let length = root.textContent?.length ?? 0;
  let young: { range: StaticRange; at: number; step: Set<StaticRange> | undefined }[] = [];
  let able: boolean | undefined;
  const colored = new Set<HTMLElement>();
  let frame = 0;

  /** Every text on the page shares the four. */
  const stepAt = (i: number) => {
    const name = `glowyx-fade-${i}`;
    const known = highlights?.get(name);
    if (known) return known;
    const made = new Highlight() as unknown as Set<StaticRange>;
    highlights?.set(name, made);
    return made;
  };
  const paint = () => {
    const now = performance.now();
    young = young.filter((one) => {
      const i = Math.floor(((now - one.at) / FADE) * fadeSteps.length);
      const step = i < fadeSteps.length ? stepAt(Math.max(0, i)) : undefined;
      if (step !== one.step) {
        one.step?.delete(one.range);
        step?.add(one.range);
        one.step = step;
      }
      return step;
    });
    if (young.length > 0) {
      frame = requestAnimationFrame(paint);
      return;
    }
    for (const { style } of colored) style.removeProperty(FADE_COLOR);
    colored.clear();
  };

  return {
    look: () => {
      if (!highlights || able === false) return;
      const before = length;
      length = root.textContent?.length ?? 0;
      let left = length - before;
      if (left <= 0) return;
      const at = performance.now();
      const texts = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = texts.lastChild(); node && left > 0; node = texts.previousNode()) {
        const end = node.nodeValue?.length ?? 0;
        const start = Math.max(0, end - left);
        left -= end - start;
        const parent = node.parentElement;
        if (end === 0 || !parent) continue;
        if (!colored.has(parent)) {
          parent.style.setProperty(FADE_COLOR, getComputedStyle(parent).color);
          colored.add(parent);
          able ??= canFade(parent);
          if (!able) break;
        }
        const range = new StaticRange({
          startContainer: node,
          startOffset: start,
          endContainer: node,
          endOffset: end,
        });
        young.push({ range, at, step: undefined });
      }
      cancelAnimationFrame(frame);
      paint();
    },
  };
}

interface BlockProps extends StreamingTextBlock {
  markdown: string;
  render: NonNullable<StreamingTextOwnProps["renderMarkdown"]>;
}

/** Drawn again only for another text. A `renderMarkdown` written in place is new at every render. */
const Block = memo(
  function Block({ markdown, index, settled, render }: BlockProps) {
    return <>{render(markdown, { index, settled })}</>;
  },
  (a, b) => a.markdown === b.markdown && a.settled === b.settled,
);

const Paragraph = memo(function Paragraph({ text, isEnd }: { text: string; isEnd: boolean }) {
  const element = useRef<HTMLParagraphElement>(null);
  // React writes all of a text anew, and takes the selection in it away. So it only writes the first
  // words, and what comes later is put behind them.
  const [first, setFirst] = useState(text);
  if (!text.startsWith(first)) setFirst(text);

  useIsomorphicLayoutEffect(() => {
    const p = element.current;
    if (!p || p.textContent === text) return;
    const words = p.firstChild as Text | null;
    // Something else stands there once the browser has translated it.
    if (words?.nodeType === Node.TEXT_NODE && text.startsWith(words.data)) {
      words.appendData(text.slice(words.length));
    } else {
      p.textContent = text;
    }
  }, [text]);

  return (
    <p
      ref={element}
      // Each begins at the side at which its language begins.
      dir="auto"
      data-slot="streaming-text-paragraph"
      data-glowyx-caret={isEnd ? "" : undefined}
      className="m-0 whitespace-pre-wrap not-first:mt-[1em]"
    >
      {first}
    </p>
  );
});

/** Plain text cut at its blank lines. */
const paragraphsOf = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .replace(/^(?:[ \t]*\n)+/, "")
    .trimEnd()
    .split(/\n(?:[ \t]*\n)+/);

/**
 * Shows an answer while it arrives. Give it the whole text so far. With `renderMarkdown` only the last
 * block is drawn again as the text grows, and half-written marks never show.
 */
export const StreamingText = forwardRef<HTMLElement, StreamingTextProps>(function StreamingText(
  {
    text,
    streaming = false,
    smooth = true,
    caret = "dot",
    fade = false,
    renderMarkdown,
    split = true,
    ...props
  },
  forwardedRef,
) {
  const { text: shown, done } = useSmoothText(text, { streaming, smooth });
  const isMarkdown = renderMarkdown !== undefined;
  const blocks = useMemo(() => {
    if (!isMarkdown) return paragraphsOf(shown);
    const pieces = split ? splitMarkdownBlocks(shown) : [shown];
    // Also at the end, since an answer may be stopped in the middle of a word.
    return pieces.map((piece, i) => (i === pieces.length - 1 ? completeMarkdown(piece) : piece));
  }, [shown, isMarkdown, split]);
  const isEmpty = blocks.every((block) => !/\S/.test(block));

  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const still = useReducedMotion();
  const hasCaret = caret !== false && !done;
  const fades = fade && !still;
  useChanges(root, hasCaret && isMarkdown, followEnd);
  useChanges(root, fades && !done, fadeNew);

  const drawn = blocks.map((block, index) => {
    const isLast = index === blocks.length - 1;
    // biome-ignore-start lint/suspicious/noArrayIndexKey: a text only grows at its end
    return renderMarkdown ? (
      <Block
        key={index}
        markdown={block}
        index={index}
        settled={done || !isLast}
        render={renderMarkdown}
      />
    ) : (
      <Paragraph key={index} text={block} isEnd={hasCaret && isLast} />
    );
    // biome-ignore-end lint/suspicious/noArrayIndexKey: a text only grows at its end
  });

  return usePart(
    "div",
    "streaming-text",
    cn(
      "wrap-break-word min-w-0",
      hasCaret && !isEmpty && [caretBase, caretLooks[caret]],
      fades && fadeSteps,
    ),
    {
      ...props,
      children: isEmpty ? hasCaret && <StreamingTextCaret variant={caret} /> : drawn,
    },
    ref,
    { "data-streaming": done ? undefined : "" },
  );
});
