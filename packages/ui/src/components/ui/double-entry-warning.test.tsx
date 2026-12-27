import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import {
  type DoubleEntry,
  DoubleEntryWarning,
  type DoubleEntryWarningOwnProps,
} from "./double-entry-warning.js";

const ana: DoubleEntry = { id: "1", title: "Ana Silva", href: "/a", alike: ["same phone number"] };
const ben: DoubleEntry = { id: "2", title: "Ben Okoro", alike: ["same name"] };
const view = (props: Partial<DoubleEntryWarningOwnProps>) => (
  <DoubleEntryWarning matches={[ana]} locale="en-US" {...props} />
);
const said = () => screen.getByRole("status").textContent;

describe("DoubleEntryWarning", () => {
  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<DoubleEntryWarning ref={ref} className="opacity-50" matches={[ana]} />);
    const region = screen.getByRole("region", { name: "Possible duplicates" });
    expect(ref.current).toBe(region);
    expect(region).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(view({}))).toContain("Ana Silva");
  });

  it("has no axe violations", async () => {
    render(view({ matches: [ana, ben], onOpen: () => {} }));
    await expectNoA11yViolations(document.body);
  });

  it("is no element without matches, and counts those over max", () => {
    const { container, rerender } = render(view({ matches: [] }));
    expect(container.querySelector("[data-slot^=double]")).toBeNull();
    rerender(view({ matches: [ana, ben], max: 1 }));
    expect(screen.getByText("and 1 more")).toBeInTheDocument();
    rerender(view({ matches: [{ ...ana, sure: true }] }));
    expect(screen.getByText("This is here already")).toBeInTheDocument();
  });

  it("keeps dismissed ones away and brings back for a new one", () => {
    const onDismiss = vi.fn();
    const form = (matches: DoubleEntry[]) => (
      <form>
        <input aria-label="Phone" />
        {view({ matches, onDismiss })}
      </form>
    );
    const { rerender } = render(form([ana]));
    fireEvent.click(screen.getByRole("button", { name: "It is a new one" }));
    expect(onDismiss).toHaveBeenCalledWith(["1"]);
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(screen.queryByRole("region")).toBeNull();
    rerender(form([ana]));
    expect(screen.queryByRole("region")).toBeNull();
    rerender(form([ana, ben]));
    expect(screen.getByRole("region")).toHaveTextContent("Ben Okoro");
    expect(screen.getByRole("region")).not.toHaveTextContent("Ana Silva");
  });

  describe("with a clock", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it("drops a late answer", async () => {
      const answers: ((entries: DoubleEntry[]) => void)[] = [];
      const find = () => new Promise<DoubleEntry[]>((done) => answers.push(done));
      const { rerender } = render(<DoubleEntryWarning find={find} watch="a" />);
      await passTime(1);
      rerender(<DoubleEntryWarning find={find} watch="ab" />);
      await passTime(399);
      expect(answers).toHaveLength(1);
      await passTime(1);
      expect(answers).toHaveLength(2);
      await act(async () => answers[1]?.([ben]));
      await act(async () => answers[0]?.([ana]));
      expect(screen.getByRole("region")).toHaveTextContent("Ben Okoro");
    });

    it("announces a set once", async () => {
      const { rerender } = render(view({}));
      await passTime(200);
      expect(said()).toBe("1 entry looks like this one");
      await passTime(6000);
      rerender(view({ matches: [{ ...ana }] }));
      await passTime(200);
      expect(said()).toBe("");
    });

    it("keeps the room for a second after matches go", async () => {
      Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
        configurable: true,
        get: () => 120,
      });
      const { container, rerender } = render(view({}));
      rerender(view({ matches: [] }));
      const room = () =>
        container.querySelector<HTMLElement>("[data-slot=double-entry-warning-room]");
      expect(room()?.style.minHeight).toBe("120px");
      await passTime(999);
      expect(room()).not.toBeNull();
      await passTime(1);
      expect(room()).toBeNull();
      delete (HTMLElement.prototype as { offsetHeight?: number }).offsetHeight;
    });
  });

  it("hydrates for a German reader without a mismatch, and then writes as they do", async () => {
    const html = renderToString(
      <DoubleEntryWarning
        matches={Array.from({ length: 1237 }, (_, i) => ({
          id: String(i),
          title: "A",
          alike: ["same"],
        }))}
      />,
    );
    expect(html).toContain("1,234");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    onTestFinished(() => container.remove());
    // What is asked without a language comes out German, as in that reader's browser.
    const Original = Intl.NumberFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "NumberFormat").mockImplementation(German);
    const onRecoverableError = vi.fn();
    await act(async () => {
      hydrateRoot(
        container,
        <DoubleEntryWarning
          matches={Array.from({ length: 1237 }, (_, i) => ({
            id: String(i),
            title: "A",
            alike: ["same"],
          }))}
        />,
        { onRecoverableError },
      );
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container).toHaveTextContent("1.234");
    vi.restoreAllMocks();
  });

  it("goes back to the field when the matches go by themselves", () => {
    const entry = { id: "a", title: "A", alike: ["same"] };
    const at = (matches: (typeof entry)[]) => (
      <>
        <input aria-label="Name" />
        <DoubleEntryWarning matches={matches} />
      </>
    );
    const { rerender } = render(at([entry]));
    screen.getByRole("button", { name: "It is a new one" }).focus();
    rerender(at([]));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });
});
