import { act, fireEvent, render as mount } from "@testing-library/react";
import { createElement, createRef, type ReactElement, type Ref, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "./a11y.js";
import { MockIntersectionObserver, MockResizeObserver, triggerIntersection } from "./observers.js";

export interface EffectContract {
  /** The slug, such as "border-beam". */
  slug: string;
  /** Renders the effect with the given props on its root. */
  render: (props: Record<string, unknown>) => ReactElement;
  /**
   * It keeps moving by itself: adds the checks of `data-paused`. `"after-first"` is for Typewriter
   * with several texts, whose first one a reveal plays. Default `false`.
   */
  continuous?: boolean | "after-first" | undefined;
  /** It is decoration: adds the checks of `aria-hidden` and of children. Default `false`. */
  decorative?: boolean | undefined;
}

/** The continuous effects that are timed in seconds and have no `speed`. */
const withoutSpeed = new Set(["gradient-text", "shimmer-text", "rotating-text"]);

/** The parts of a selector list. A comma inside `:is(…)` or `:has(…)` separates nothing. */
function selectorsOf(list: string): string[] {
  const parts = [""];
  let depth = 0;
  for (const char of list) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && depth === 0) parts.push("");
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim());
}

/** Every selector and every keyframe name of an effect's CSS, whatever @media they are in. */
export function readCss(css: string): { selectors: string[]; keyframes: string[] } {
  const selectors: string[] = [];
  const keyframes: string[] = [];
  const open: string[] = [];
  let text = "";
  for (const char of css) {
    if (char === "{") {
      const head = text.trim();
      if (head.startsWith("@keyframes")) keyframes.push(head.slice("@keyframes".length).trim());
      // Inside @keyframes, "from" and "50%" are no selectors.
      else if (!head.startsWith("@") && !open.some((rule) => rule.startsWith("@keyframes"))) {
        selectors.push(...selectorsOf(head));
      }
      open.push(head);
      text = "";
    } else if (char === "}") {
      open.pop();
      text = "";
    } else if (char === ";") text = "";
    else text += char;
  }
  return { selectors, keyframes };
}

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

/** Which listeners on `window` and `document` were added since this call and not taken off again. */
export function countListeners(): () => string[] {
  const held: { target: string; type: string; listener: unknown; capture: boolean }[] = [];
  const drop = (one: (typeof held)[number]) => {
    const at = held.indexOf(one);
    if (at >= 0) held.splice(at, 1);
  };
  const captures = (options: unknown) =>
    typeof options === "object" && options !== null
      ? Boolean((options as AddEventListenerOptions).capture)
      : Boolean(options);
  for (const [name, target] of [
    ["window", window],
    ["document", document],
  ] as const) {
    const find = (type: string, listener: unknown, options: unknown) =>
      held.findIndex(
        (one) =>
          one.target === name &&
          one.type === type &&
          one.listener === listener &&
          one.capture === captures(options),
      );
    const { addEventListener, removeEventListener } = target;
    vi.spyOn(target, "addEventListener").mockImplementation(
      (...args: Parameters<typeof addEventListener>) => {
        const [type, listener, options] = args;
        const { once, signal } = Object(options) as AddEventListenerOptions;
        if (listener && !signal?.aborted && find(type, listener, options) < 0) {
          const one = { target: name, type, listener, capture: captures(options) };
          held.push(one);
          // These two the browser takes off by itself.
          signal?.addEventListener("abort", () => drop(one));
          if (once) addEventListener.call(target, type, () => drop(one), options);
        }
        addEventListener.apply(target, args);
      },
    );
    vi.spyOn(target, "removeEventListener").mockImplementation(
      (...args: Parameters<typeof removeEventListener>) => {
        const at = find(args[0], args[1], args[2]);
        if (at >= 0) held.splice(at, 1);
        removeEventListener.apply(target, args);
      },
    );
  }
  return () => held.map(({ target, type }) => `${target}: ${type}`);
}

/** Whether the element holds words, and a screen reader is told none of them. */
export function losesItsWords(root: Element): boolean {
  const copy = root.cloneNode(true) as Element;
  for (const style of copy.querySelectorAll("style")) style.remove();
  if (!copy.textContent?.trim()) return false;
  for (const hidden of copy.querySelectorAll("[aria-hidden=true]")) hidden.remove();
  return copy.matches("[aria-hidden=true]") || !copy.textContent.trim();
}

/** How many MutationObservers were started since this call and not disconnected. */
function countMutationObservers(): () => number {
  const held = new Set<MutationObserver>();
  const { observe, disconnect } = MutationObserver.prototype;
  vi.spyOn(MutationObserver.prototype, "observe").mockImplementation(function (
    this: MutationObserver,
    ...args
  ) {
    held.add(this);
    observe.apply(this, args);
  });
  vi.spyOn(MutationObserver.prototype, "disconnect").mockImplementation(function (
    this: MutationObserver,
  ) {
    held.delete(this);
    disconnect.call(this);
  });
  return () => held.size;
}

/**
 * The rules every effect keeps, as unit tests. Give `render` children without classes: a class of
 * the caller's own is not for the effect to mark.
 */
export function testEffectContract({
  slug,
  render,
  continuous = false,
  decorative = false,
}: EffectContract): void {
  const mark = `data-glowyx-${slug}`;
  const rootIn = (container: ParentNode): HTMLElement => {
    const root = container.querySelector<HTMLElement>(`[${mark}]`);
    if (!root) throw new Error(`No element with ${mark}`);
    return root;
  };
  const show = (props: Record<string, unknown> = {}) => {
    const { container, ...rest } = mount(render(props));
    return { container, root: () => rootIn(container), ...rest };
  };
  const sent = (props: Record<string, unknown> = {}) => renderToString(render(props));
  /** `data-paused` in the server's HTML: undefined where the root has none. */
  const sentPaused = (props: Record<string, unknown> = {}) => {
    const box = document.createElement("div");
    box.innerHTML = sent(props);
    return rootIn(box).getAttribute("data-paused");
  };

  describe(`what every effect does (${slug})`, () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
      Reflect.deleteProperty(document, "visibilityState");
    });

    it("puts the caller's className last, and passes style, id, handlers and ref to the root", () => {
      const plain = show();
      const own = [...plain.root().style];
      plain.unmount();
      const ref = createRef<HTMLElement>();
      const onClick = vi.fn();
      const { root } = show({
        ref: ref as Ref<HTMLElement>,
        id: "mine",
        className: "caller",
        style: { color: "red" },
        onClick,
      });
      expect(root()).toBe(ref.current);
      expect(root()).toHaveAttribute("id", "mine");
      expect([...root().classList].at(-1)).toBe("caller");
      expect(root().style.color).toBe("red");
      expect([...root().style], "the effect's own style beside the caller's").toEqual(
        expect.arrayContaining(own),
      );
      fireEvent.click(root());
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("marks its root and every element inside with a class as ours", () => {
      const { root } = show();
      const drawn = [root(), ...root().querySelectorAll("[class]")];
      const unmarked = drawn.filter(
        (el) => !el.hasAttribute("data-slot") && el.classList[0] !== "glowyx",
      );
      expect(unmarked.map((el) => el.outerHTML)).toEqual([]);
      if (root().hasAttribute("data-slot")) expect(root()).not.toHaveClass("glowyx");
    });

    it("keeps its attributes on another element, and lets go of the first", () => {
      const { root, rerender } = show();
      const first = root();
      const names = first.getAttributeNames();
      const watching = (el: Element) => [
        [...MockIntersectionObserver.instances].filter((o) => o.elements.has(el)).length,
        [...MockResizeObserver.instances].filter((o) => o.elements.has(el)).length,
      ];
      const before = watching(first);
      rerender(render({ render: <section /> }));
      expect(root().tagName).toBe("SECTION");
      expect(root().getAttributeNames()).toEqual(expect.arrayContaining(names));
      expect(watching(root())).toEqual(before);
      expect(watching(first)).toEqual([0, 0]);
    });

    it("brings CSS that React 18 can send, and that touches nothing but this effect", () => {
      const css = [...sent().matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
        .map((m) => m[1])
        .join("");
      // React 18 escapes these in a <style>, and the browser drops the rule.
      expect(css).not.toMatch(/[&<>"']/);
      const { selectors, keyframes } = readCss(css);
      expect(
        selectors.filter((s) => !s.startsWith(`[${mark}]`) && !s.startsWith(`[data-${slug}-`)),
      ).toEqual([]);
      expect(keyframes.filter((name) => !name.startsWith(`glowyx-${slug}-`))).toEqual([]);
    });

    it("renders the same on the server each time", () => {
      expect(sent()).toContain(mark);
      expect(sent()).toBe(sent());
    });

    it("hydrates in StrictMode without a word in the console", async () => {
      const said = [vi.spyOn(console, "error"), vi.spyOn(console, "warn")];
      const app = <StrictMode>{render({})}</StrictMode>;
      const container = document.createElement("div");
      container.innerHTML = renderToString(app);
      document.body.append(container);
      const onRecoverableError = vi.fn();
      const root = await act(async () => hydrateRoot(container, app, { onRecoverableError }));
      // This server runs in jsdom, so an effect finds a document and takes useLayoutEffect, as in a
      // browser. React 18 warns about that. scripts/package/layout-effects.test.ts holds what a real
      // server gets.
      const calls = said
        .flatMap((spy) => spy.mock.calls)
        .filter(([text]) => !/^Warning: useLayoutEffect does nothing/.test(String(text)));
      expect(calls).toEqual([]);
      expect(onRecoverableError).not.toHaveBeenCalled();
      await act(async () => root.unmount());
      container.remove();
    });

    it("leaves nothing behind when it goes", () => {
      // React puts listeners of its own on the document with the first root, and keeps them.
      show().unmount();
      const listeners = countListeners();
      const mutationObservers = countMutationObservers();
      // Not setImmediate: jsdom itself uses it whenever a <style> is added.
      vi.useFakeTimers({
        toFake: [
          "setTimeout",
          "clearTimeout",
          "setInterval",
          "clearInterval",
          "requestAnimationFrame",
          "cancelAnimationFrame",
          "performance",
        ],
      });
      const { root, unmount } = show();
      act(() => triggerIntersection(root(), true));
      fireEvent.pointerEnter(root(), { pointerType: "mouse", clientX: 5, clientY: 5 });
      fireEvent.pointerMove(root(), { pointerType: "mouse", clientX: 6, clientY: 6 });
      fireEvent.click(root(), { clientX: 5, clientY: 5 });
      unmount();
      expect(listeners()).toEqual([]);
      expect(vi.getTimerCount(), "timers and frames").toBe(0);
      expect(
        {
          intersection: MockIntersectionObserver.instances.size,
          resize: MockResizeObserver.instances.size,
          mutation: mutationObservers(),
        },
        "observers",
      ).toEqual({ intersection: 0, resize: 0, mutation: 0 });
    });

    it("has no accessibility violations", async () => {
      await expectNoA11yViolations(show().container);
    });

    if (continuous) {
      it("waits on the server, and says when it was asked to stop", () => {
        expect(sentPaused()).toBe(continuous === "after-first" ? null : "");
        expect(sentPaused({ paused: true })).toBe("asked");
      });

      it("stays asked while paused is set, on screen and off", () => {
        const { root } = show({ paused: true });
        expect(root()).toHaveAttribute("data-paused", "asked");
        act(() => triggerIntersection(root(), true));
        expect(root()).toHaveAttribute("data-paused", "asked");
      });
    }

    if (continuous === true) {
      it("runs only on screen and in a visible tab", () => {
        const { root } = show();
        expect(root()).toHaveAttribute("data-paused", "");
        act(() => triggerIntersection(root(), true));
        expect(root()).not.toHaveAttribute("data-paused");
        act(() => setVisibility("hidden"));
        expect(root()).toHaveAttribute("data-paused", "");
        act(() => setVisibility("visible"));
        expect(root()).not.toHaveAttribute("data-paused");
        act(() => triggerIntersection(root(), false));
        expect(root()).toHaveAttribute("data-paused", "");
      });
    }

    if (continuous && !withoutSpeed.has(slug)) {
      it.each([0, -1, Number.NaN])("holds still at speed %s", (speed) => {
        expect(sentPaused({ speed })).toBe("asked");
      });

      it("takes an endless speed for 1", () => {
        expect(sent({ speed: Number.POSITIVE_INFINITY })).toBe(sent({ speed: 1 }));
      });
    }

    if (!decorative) {
      it("tells a screen reader its words", () => {
        expect(losesItsWords(show().root())).toBe(false);
      });

      it("leaves the address out of a link that runs a script, which React 18 lets through", () => {
        // biome-ignore lint/security/noScriptUrl: the address that must not get through
        const link = createElement("a", { href: "javascript:alert(1)" });
        const { root } = show({ render: link });
        expect(root().tagName).toBe("A");
        expect(root()).not.toHaveAttribute("href");
        expect(root()).toHaveAttribute("aria-disabled", "true");
      });
    }

    if (decorative) {
      it("stays hidden from assistive tech, and takes no children", () => {
        const { root } = show({ "aria-hidden": "false", children: <i data-stray="" /> });
        expect(root()).toHaveAttribute("aria-hidden", "true");
        expect(root().querySelector("[data-stray]")).toBeNull();
      });
    }
  });
}
