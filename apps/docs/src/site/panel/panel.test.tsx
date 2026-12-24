// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Button, Slider, Toggle } from "glowyx-ui";
import { type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setMotionPaused } from "../motion";
import type { Control } from "./control.ts";
import { controlled } from "./controlled.tsx";
import { Panel, type PanelProps } from "./panel";
import type { Template } from "./print.ts";

const Shown = controlled("Button", Button);
const variant: Control = {
  part: "Button",
  prop: "variant",
  kind: "chips",
  options: ["default", "outline", "ghost"],
  start: "default",
  default: "default",
};
const loading: Control = {
  part: "Button",
  prop: "loading",
  kind: "switch",
  start: false,
  default: false,
};
const words: Control = { part: "Button", prop: "children", kind: "text", start: "Save" };

/** `<Part />` or `<Part>Save</Part>` alone, after as many lines of data as asked for. */
function templateOf(part: string, text?: string, lines = 0): Template {
  const end = text === undefined ? " />" : `>${text}</${part}>`;
  const data = Array.from({ length: lines }, (_, index) => `const n${index} = ${index};\n`);
  return {
    pieces: [
      ["f", `import { ${part} } from "glowyx-ui";\n\n${data.join("")}`],
      {
        part,
        raw: [["f", `<${part}${end}`]],
        indent: 0,
        breaks: "line",
        attributes: [],
        end: text === undefined ? "/>" : ">",
        ...(text !== undefined && { text }),
      },
    ],
    head: 1,
  };
}

const base: PanelProps = {
  title: "Button",
  stage: "center",
  controls: [words, variant, loading],
  template: templateOf("Button", "Save"),
  children: <Shown>Save</Shown>,
};
const show = (props: Partial<PanelProps> = {}) => render(<Panel {...base} {...props} />);
const code = () => screen.getByRole("group", { name: "Code" }).textContent;
const onStage = () => {
  const stage = document.querySelector<HTMLElement>("[data-panel-stage]");
  if (!stage) throw new Error("no stage");
  return within(stage);
};
const press = (name: string | RegExp, role = "button") =>
  fireEvent.click(screen.getByRole(role, { name }));

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete document.documentElement.dataset.motion;
});

describe("a panel's controls", () => {
  it("change the stage and the code together", () => {
    show();
    const stood = onStage().getByRole("button", { name: "Save" });
    expect(stood.dataset.variant).toBe("default");
    press("outline");
    expect(onStage().getByRole("button", { name: "Save" })).toBe(stood);
    expect(stood.dataset.variant).toBe("outline");
    expect(code()).toContain('<Button variant="outline">Save</Button>');
    fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "Send" } });
    expect(stood.textContent).toBe("Send");
    expect(code()).toContain('<Button variant="outline">Send</Button>');
    press("loading", "switch");
    expect(stood.getAttribute("aria-busy")).toBe("true");
    expect(code()).toContain('<Button variant="outline" loading>\n  Send\n</Button>');
  });

  it("leave a prop out at its default, and keep the chosen chip when it is pressed again", () => {
    show();
    press("outline");
    press("outline");
    expect(screen.getByRole("button", { name: "outline" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    press("default");
    expect(code()).toContain("<Button>Save</Button>");
  });

  it("take a prop away again when nothing says what it is without", () => {
    const { default: _default, start: _start, ...open } = variant;
    show({ controls: [open] });
    press("ghost");
    expect(code()).toContain('variant="ghost"');
    press("ghost");
    expect(code()).toContain("<Button>Save</Button>");
  });

  it("are named after the prop, in a group for each part", () => {
    show();
    const part = screen.getByRole("group", { name: "Button" });
    expect(within(part).getByRole("group", { name: "variant" })).toBeTruthy();
    expect(within(part).getByRole("switch", { name: "loading" })).toBeTruthy();
  });

  it("come in every kind", async () => {
    // Four files, each fetched when it is wanted.
    const soon = { timeout: 20_000 };
    const more: Control[] = [
      { part: "Button", prop: "speed", kind: "slider", start: 1, range: [0, 3, 0.25] },
      { part: "Button", prop: "limit", kind: "number", start: 5000, step: 500 },
      { part: "Button", prop: "colors", kind: "colors", start: ["red", "blue"] },
      { part: "Button", prop: "side", kind: "select", start: "a", options: ["a", "b"] },
    ];
    show({ controls: more });
    await waitFor(() => expect(document.querySelector("[type=range]")).toBeTruthy(), soon);
    const limit = await screen.findByRole("textbox", { name: "limit" }, soon);
    expect(await screen.findByRole("textbox", { name: "colors 2" }, soon)).toBeTruthy();
    expect(await screen.findByRole("combobox", { name: "side" }, soon)).toBeTruthy();
    // Halfway through typing another number, the last one stays.
    fireEvent.change(limit, { target: { value: "" } });
    expect(code()).toContain("<Button>Save</Button>");
  });

  it("keep those that show little behind a button", () => {
    const controls = Array.from({ length: 11 }, (_, index) => ({
      ...loading,
      prop: `p${index}`,
      ...(index % 4 === 1 && { folded: true as const }),
    }));
    show({ controls });
    expect(screen.getAllByRole("switch")).toHaveLength(8);
    expect(screen.queryByRole("switch", { name: "p5" })).toBeNull();
    press("3 more");
    expect(screen.getAllByRole("switch")).toHaveLength(11);
    expect(screen.getByRole("button", { name: "Show fewer" }).ariaExpanded).toBe("true");
  });

  it("take the focus when an address leads to one, folded away or not", async () => {
    show({ controls: [variant, { ...loading, folded: true }] });
    const go = (hash: string) =>
      act(async () => {
        location.hash = hash;
        dispatchEvent(new HashChangeEvent("hashchange"));
      });
    await go("control-Button-loading");
    const sought = await screen.findByRole("switch", { name: "loading" });
    await waitFor(() => expect(document.activeElement).toBe(sought));
    press("outline");
    await go("control-Button-variant");
    const chosen = screen.getByRole("button", { name: "outline" });
    await waitFor(() => expect(document.activeElement).toBe(chosen));
    location.hash = "";
  });
});

describe("Reset", () => {
  it("takes everything back, keeps the focus, and says so", () => {
    show();
    const reset = screen.getByRole("button", { name: "Reset" });
    expect(reset.getAttribute("aria-disabled")).toBe("true");
    press("outline");
    expect(reset.getAttribute("aria-disabled")).not.toBe("true");
    act(() => reset.focus());
    fireEvent.click(reset);
    expect(code()).toContain("<Button>Save</Button>");
    expect(document.activeElement).toBe(reset);
    expect(screen.getByText("The playground is back to how it opened.")).toBeTruthy();
  });

  it("is dimmed again when a value is changed back by hand", () => {
    show();
    press("outline");
    press("default");
    const reset = screen.getByRole("button", { name: "Reset" });
    expect(reset.getAttribute("aria-disabled")).toBe("true");
  });
});

function Counter({ children }: { children?: ReactNode }) {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      {`count ${count}`}
      {children}
    </button>
  );
}

function Breaks(): never {
  throw new Error("broken");
}

function Once({ onStart }: { onStart: () => void }) {
  useState(onStart);
  return null;
}

describe("the scene", () => {
  it("starts again for a prop that is read once, and only then", () => {
    const Held = controlled("Toggle", Toggle);
    const read: Control = { ...loading, part: "Toggle", prop: "defaultPressed", remount: true };
    show({
      controls: [read, { ...loading, part: "Toggle", prop: "disabled" }],
      children: (
        <>
          <Counter />
          <Held>Bold</Held>
        </>
      ),
    });
    press("count 0");
    press("disabled", "switch");
    expect(screen.getByRole("button", { name: "count 1" })).toBeTruthy();
    press("defaultPressed", "switch");
    expect(screen.getByRole("button", { name: "count 0" })).toBeTruthy();
    expect(onStage().getByRole("button", { name: "Bold" }).ariaPressed).toBe("true");
  });

  it("leaves the code standing when it throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    show({ children: <Breaks /> });
    expect(screen.getByText("This example couldn't load.")).toBeTruthy();
    expect(code()).toContain("<Button>Save</Button>");
    vi.restoreAllMocks();
  });
});

describe("a piece that throws for one value", () => {
  it("is there again with the next change", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Picky = controlled("Button", ({ variant: look }: { variant?: string }) => {
      if (look === "ghost") throw new Error("no ghosts");
      return <p>{look ?? "plain"}</p>;
    });
    show({ children: <Picky /> });
    press("ghost");
    expect(screen.getByText("This example couldn't load.")).toBeTruthy();
    press("outline");
    expect(screen.queryByText("This example couldn't load.")).toBeNull();
    expect(onStage().getByText("outline")).toBeTruthy();
    vi.restoreAllMocks();
  });
});

describe("motion", () => {
  const Moving = controlled("Slider", ({ paused, loop }: { paused?: boolean; loop?: boolean }) => (
    <p>{`paused ${paused === true}, loop ${loop !== false}`}</p>
  ));
  const moving: Partial<PanelProps> = {
    title: "Aurora",
    controls: [{ ...loading, part: "Slider", prop: "loop", start: true, default: true }],
    template: templateOf("Slider"),
    moves: { part: "Slider", how: "always", loop: "Slider" },
    children: <Moving />,
  };

  it("pauses with the prop, which the code then has, also after Reset", () => {
    show(moving);
    press(/^Pause ?Aurora$/);
    expect(screen.getByText("paused true, loop true")).toBeTruthy();
    expect(code()).toContain("<Slider paused />");
    press("loop", "switch");
    expect(code()).toContain("<Slider loop={false} paused />");
    press("Reset");
    expect(code()).toContain("<Slider paused />");
    press(/^Play ?Aurora$/);
    expect(code()).toContain("<Slider />");
  });

  it("keeps the setting for the whole site out of the code", async () => {
    show(moving);
    await act(async () => setMotionPaused(true));
    expect(screen.getByText("paused true, loop true")).toBeTruthy();
    expect(code()).toContain("<Slider />");
    press(/^Play ?Aurora$/);
    expect(screen.getByText("paused false, loop true")).toBeTruthy();
    expect(code()).toContain("<Slider />");
  });

  it("can be played again once it ends", () => {
    show(moving);
    expect(screen.queryByRole("button", { name: /^Play again/ })).toBeNull();
    press("loop", "switch");
    const names = onStage()
      .getAllByRole("button")
      .map((button) => button.textContent);
    expect(names).toEqual(["Play again Aurora", "Pause Aurora"]);
  });

  it("can be paused while something in sight turns without end, such as a spinner", () => {
    const turning = (checkVisibility: () => boolean) =>
      Object.assign(new EventTarget(), {
        effect: {
          target: { checkVisibility },
          getTiming: () => ({ iterations: Number.POSITIVE_INFINITY }),
        },
      });
    // The ring of a Send button that waits, and the spinner of a picture on its way.
    const [clear, spinner] = [turning(() => false), turning(() => true)];
    let all = [clear, spinner];
    Object.assign(HTMLElement.prototype, { getAnimations: () => all });
    show();
    expect(screen.getByRole("button", { name: /^Pause/ })).toBeTruthy();
    // The picture has come. An element that is gone says nothing any more, but its animation does.
    all = [clear];
    act(() => void spinner.dispatchEvent(new Event("cancel")));
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
  });

  it("plays again by itself, 300 ms after the last change", () => {
    vi.useFakeTimers();
    const started = vi.fn();
    show({ moves: { how: "once" }, children: <Once onStart={started} /> });
    started.mockClear();
    for (const name of ["outline", "ghost", "outline"]) {
      press(name);
      act(() => vi.advanceTimersByTime(100));
    }
    expect(started).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(200));
    expect(started).toHaveBeenCalledTimes(1);
  });
});

describe("the code", () => {
  it("folds when it is long, once and for all", () => {
    show({ template: templateOf("Button", "Save", 20) });
    const box = document.querySelector("[data-panel-code]");
    expect(box?.hasAttribute("data-folded")).toBe(true);
    press("Show all 23 lines");
    expect(box?.hasAttribute("data-folded")).toBe(false);
    press("Show fewer lines");
    expect(box?.hasAttribute("data-folded")).toBe(true);
    cleanup();
    show();
    expect(screen.queryByRole("button", { name: /lines$/ })).toBeNull();
  });

  it("lights up what a control wrote", () => {
    show();
    press("outline");
    const lit = () => [...document.querySelectorAll("[data-lit]")];
    const first = lit();
    expect(first.map((run) => run.textContent).join("")).toBe('variant="outline"');
    press("ghost");
    expect(
      lit()
        .map((run) => run.textContent)
        .join(""),
    ).toBe('variant="ghost"');
    expect(first.some((run) => run.isConnected)).toBe(false);
  });
});

it("has the piece, its controls and all of the code in the server's HTML", () => {
  const html = renderToString(
    <Panel {...base} template={templateOf("Button", "Save", 20)}>
      <Slider aria-label="Volume" defaultValue={3} />
    </Panel>,
  );
  expect(html).toContain("Volume");
  expect(html).toContain("outline");
  expect(html).toContain("const n19 = 19;");
});
