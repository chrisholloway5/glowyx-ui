import { act, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { type UseMutationObserverOptions, useMutationObserver } from "./use-mutation-observer.js";

function Box({
  onChange,
  tag: Tag = "div",
  ...options
}: UseMutationObserverOptions & {
  onChange: Parameters<typeof useMutationObserver>[1];
  tag?: "div" | "section";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useMutationObserver(ref, onChange, options);
  return <Tag ref={ref} data-testid="box" />;
}

const box = () => screen.getByTestId("box");

/** Lets the browser hand its records over, as it does in a microtask after the change. */
async function settle(change: () => void) {
  await act(async () => {
    change();
    await Promise.resolve();
  });
}

const told = (onChange: ReturnType<typeof vi.fn>) =>
  onChange.mock.calls.flatMap(([records]) => records as MutationRecord[]);

describe("useMutationObserver", () => {
  it("tells of a child that is added, a text that changes and an attribute", async () => {
    const onChange = vi.fn();
    render(<Box onChange={onChange} childList subtree characterData attributes />);
    const text = document.createTextNode("one");
    await settle(() => {
      box().append(text);
    });
    await settle(() => {
      text.nodeValue = "two";
    });
    await settle(() => {
      box().setAttribute("class", "marked");
    });

    const records = told(onChange);
    expect(records.map((record) => record.type)).toEqual([
      "childList",
      "characterData",
      "attributes",
    ]);
    expect(records[0]?.target).toBe(box());
    expect(records[0]?.addedNodes).toHaveLength(1);
    expect(records[2]?.attributeName).toBe("class");
    expect(onChange.mock.calls[0]?.[1]).toBeInstanceOf(MutationObserver);
  });

  it("keeps one watch for a new handler and for options that say the same", async () => {
    const observe = vi.spyOn(MutationObserver.prototype, "observe");
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Box onChange={first} attributes attributeFilter={["class"]} />);
    rerender(<Box onChange={second} attributes attributeFilter={["class"]} />);
    expect(observe).toHaveBeenCalledTimes(1);

    await settle(() => {
      box().setAttribute("class", "marked");
    });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    observe.mockRestore();
  });

  it("watches anew when the options say something else", () => {
    const observe = vi.spyOn(MutationObserver.prototype, "observe");
    const { rerender } = render(<Box onChange={() => {}} attributes />);
    rerender(<Box onChange={() => {}} attributes attributeFilter={["class", "id"]} />);
    expect(observe).toHaveBeenCalledTimes(2);
    expect(observe.mock.calls[1]?.[1]).toMatchObject({
      attributes: true,
      attributeFilter: ["class", "id"],
    });
    observe.mockRestore();
  });

  it("tells what it found before it watches anew", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<Box onChange={onChange} attributes />);
    box().setAttribute("class", "marked");
    rerender(<Box onChange={onChange} attributes attributeFilter={["class", "id"]} />);
    await settle(() => {});
    expect(told(onChange).map((record) => record.type)).toEqual(["attributes"]);
  });

  it("says nothing while enabled is false and nothing after unmounting", async () => {
    const onChange = vi.fn();
    const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect");
    const { rerender, unmount } = render(<Box onChange={onChange} />, { wrapper: StrictMode });
    const element = box();

    rerender(<Box onChange={onChange} enabled={false} />);
    await settle(() => {
      element.append(document.createElement("span"));
    });
    expect(onChange).not.toHaveBeenCalled();

    rerender(<Box onChange={onChange} />);
    await settle(() => {
      element.append(document.createElement("span"));
    });
    expect(onChange).toHaveBeenCalledTimes(1);

    act(unmount);
    await settle(() => {
      element.append(document.createElement("span"));
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalled();
    disconnect.mockRestore();
  });

  it("follows an element that is replaced by another", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<Box onChange={onChange} />);
    const old = box();
    rerender(<Box onChange={onChange} tag="section" />);
    const next = box();

    await settle(() => {
      old.append(document.createElement("span"));
    });
    await settle(() => {
      next.append(document.createElement("span"));
    });
    expect(told(onChange).map((record) => record.target)).toEqual([next]);
  });

  it("watches children and their children when no kind of change is given", () => {
    const observe = vi.spyOn(MutationObserver.prototype, "observe");
    render(<Box onChange={() => {}} />);
    expect(observe.mock.calls[0]?.[1]).toEqual({ childList: true, subtree: true });
    observe.mockRestore();
  });

  it("takes a list of names for a wish to watch attributes, and nothing else", async () => {
    const onChange = vi.fn();
    render(<Box onChange={onChange} attributeFilter={["class"]} />);
    await settle(() => {
      box().append(document.createElement("span"));
      box().setAttribute("title", "one");
      box().setAttribute("class", "marked");
    });
    expect(told(onChange).map((record) => record.attributeName)).toEqual(["class"]);
  });

  it("watches nothing, and doesn't break the page, when every kind is off", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<Box onChange={onChange} attributes={false} />);
    await settle(() => box().setAttribute("class", "marked"));
    expect(onChange).not.toHaveBeenCalled();

    rerender(<Box onChange={onChange} attributes />);
    await settle(() => box().setAttribute("class", "plain"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("does nothing on a server", () => {
    expect(renderToString(<Box onChange={() => {}} />)).toContain("box");
  });
});
