import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import {
  type CSSProperties,
  forwardRef,
  type ReactElement,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useInView } from "../src/hooks/use-in-view.js";
import { usePageVisible } from "../src/hooks/use-page-visible.js";
import { useRender } from "../src/hooks/use-render.js";
import { countListeners, losesItsWords, readCss, testEffectContract } from "./effect-contract.js";

describe("readCss", () => {
  it("finds the selectors and keyframes in nested rules", () => {
    const css =
      "@media (hover:hover){[data-a]:not([b],[c]) i,[data-d]:has(:is(a,b)){color:red;top:0}" +
      "@keyframes k{from{top:0}50%,to{top:1px}}}[data-e]{left:0}";
    expect(readCss(css)).toEqual({
      selectors: ["[data-a]:not([b],[c]) i", "[data-d]:has(:is(a,b))", "[data-e]"],
      keyframes: ["k"],
    });
  });
});

describe("countListeners", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names what is left, and not what the browser takes off by itself", () => {
    const left = countListeners();
    const leaving = new AbortController();
    const { signal } = leaving;
    const listener = () => {};
    window.addEventListener("pointerup", listener, { once: true });
    window.addEventListener("resize", listener, { signal });
    document.addEventListener("scroll", listener, true);
    expect(left()).toEqual(["window: pointerup", "window: resize", "document: scroll"]);
    window.dispatchEvent(new Event("pointerup"));
    leaving.abort();
    expect(left()).toEqual(["document: scroll"]);
    document.removeEventListener("scroll", listener, true);
    window.addEventListener("resize", listener, { signal });
    expect(left()).toEqual([]);
  });
});

it("losesItsWords finds words that only the eye gets", () => {
  const holds = (html: string) => {
    const root = document.createElement("span");
    root.innerHTML = html;
    return root;
  };
  const both = '<b class="sr-only">Hi</b><b aria-hidden="true">Hi</b><style>a{}</style>';
  for (const html of ["Hi", both, "", "<style>a{}</style>"]) {
    expect(losesItsWords(holds(html)), html).toBe(false);
  }
  expect(losesItsWords(holds('<b aria-hidden="true">Hi</b><style>a{}</style>'))).toBe(true);
  const hidden = holds("Hi");
  hidden.setAttribute("aria-hidden", "true");
  expect(losesItsWords(hidden)).toBe(true);
});

/** As an effect that measures before the first paint has it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

// The smallest effect that keeps every rule: if the contract is wrong, this fails with it.
const Lamp = forwardRef<HTMLElement, Record<string, unknown>>(function Lamp(
  { render, className, style, speed, paused, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const visible = usePageVisible();
  useBrowserLayoutEffect(() => {}, []);
  const stopped = paused === true || !(Number(speed ?? 1) > 0);
  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-lamp": "",
    "data-paused": stopped ? "asked" : inView && visible ? undefined : "",
    className: cn("glowyx", className as string),
    style: { "--glowyx-lamp-1": "red", ...(style as CSSProperties) },
    children: (
      <style>
        {
          "[data-glowyx-lamp]{animation:glowyx-lamp-on 1s}@keyframes glowyx-lamp-on{from{opacity:0}}"
        }
      </style>
    ),
  };
  return useRender({
    defaultTagName: "div",
    render: render as ReactElement,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});

testEffectContract({
  slug: "lamp",
  render: (props) => <Lamp {...props} />,
  continuous: true,
  decorative: true,
});
