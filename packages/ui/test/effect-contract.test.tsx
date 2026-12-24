import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { forwardRef, type ReactElement, useRef } from "react";
import { describe, expect, it } from "vitest";
import { useInView } from "../src/hooks/use-in-view.js";
import { usePageVisible } from "../src/hooks/use-page-visible.js";
import { readCss, testEffectContract } from "./effect-contract.js";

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

// The smallest effect that keeps every rule: if the contract is wrong, this fails with it.
const Lamp = forwardRef<HTMLElement, Record<string, unknown>>(function Lamp(
  { render, className, speed, paused, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const visible = usePageVisible();
  const stopped = paused === true || !(Number(speed ?? 1) > 0);
  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-lamp": "",
    "data-paused": stopped ? "asked" : inView && visible ? undefined : "",
    className: cn("glowyx", className as string),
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
