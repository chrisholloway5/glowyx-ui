/**
 * How a control looks under the pointer, with the focus and pressed. The library's sheets say it with
 * `:hover` and the like, and the browser's own tools can hold an element in such a state.
 */
import type { CDPSession, Page } from "@playwright/test";
import { calm } from "./open.ts";

export const states = ["hover", "focus", "pressed"] as const;
export type State = (typeof states)[number];

const pseudo: Record<State, string[]> = {
  hover: ["hover"],
  focus: ["focus", "focus-visible"],
  pressed: ["hover", "active"],
};

type Values = Readonly<Record<string, string>>;
/** The property of a component that says it. Most have one already, for what is switched off or wrong. */
export const STATE = "state";

/**
 * The combinations whose states are shown: those that differ in one property at most from what is there
 * when nothing is set. All of them would be three times the variants for hardly more to see.
 */
export function restingOnes(all: readonly Values[], first: Values): number[] {
  const usual = (axis: string) => first[axis] ?? all[0]?.[axis];
  return all.flatMap((values, at) => {
    const off = Object.entries(values).filter(([axis, value]) => value !== usual(axis));
    return off.length <= 1 && off.every(([axis]) => axis !== STATE) ? [at] : [];
  });
}

const MARK = "data-figma-held";
export const HELD = `[${MARK}]`;
const CONTROLS =
  'button,a[href],input:not([type="hidden"]),textarea,select,summary,[tabindex],[role="button"],[contenteditable]';

/**
 * Marks these of the elements that a selector finds, and finds the one control in each. False when one
 * has none or several: then nobody can say which of them the state is of. In a toolbar the Tab key stops
 * at one of several, and at another one next time.
 */
async function markControls(page: Page, selector: string, at: readonly number[]): Promise<boolean> {
  return page.evaluate(
    ([selector, at, mark, controls]) => {
      const all = [...document.querySelectorAll(selector)];
      return at
        .map((index) => {
          const element = all[index];
          element?.setAttribute(mark, "");
          const found = [...(element?.querySelectorAll<HTMLElement>(controls) ?? [])].filter(
            (one) =>
              (one.tabIndex >= 0 || one.closest('[role="toolbar"]')) &&
              one.getClientRects().length > 0,
          );
          const [control] = found;
          control?.setAttribute(`${mark}-control`, "");
          return found.length === 1 && control?.matches(":disabled") === false;
        })
        .every(Boolean);
    },
    [selector, at, MARK, CONTROLS] as const,
  );
}

/** Holds controls in a state while something looks at them. */
export class Holder {
  readonly #page: Page;
  readonly #tools: CDPSession;
  readonly #nodes: readonly number[];

  private constructor(page: Page, tools: CDPSession, nodes: readonly number[]) {
    this.#page = page;
    this.#tools = tools;
    this.#nodes = nodes;
  }

  /** Nothing when the elements aren't one control each. */
  static async of(page: Page, selector: string, at: readonly number[]): Promise<Holder | null> {
    if (at.length === 0 || !(await markControls(page, selector, at))) return null;
    const tools = await page.context().newCDPSession(page);
    await tools.send("DOM.enable");
    await tools.send("CSS.enable");
    const { root } = await tools.send("DOM.getDocument", { depth: 0 });
    const { nodeIds } = await tools.send("DOM.querySelectorAll", {
      nodeId: root.nodeId,
      selector: `[${MARK}-control]`,
    });
    return new Holder(page, tools, nodeIds);
  }

  async hold(state: State | null): Promise<void> {
    const forcedPseudoClasses = state ? pseudo[state] : [];
    for (const nodeId of this.#nodes)
      await this.#tools.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses });
    await calm(this.#page);
  }

  async release(): Promise<void> {
    await this.hold(null);
    await this.#tools.detach();
  }
}
