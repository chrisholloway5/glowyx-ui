import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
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
    const region = screen.getByRole("region");
    expect(region).toHaveTextContent(/^This may be here already/);
    expect(region).toHaveAttribute("data-tone", "info");
    expect(region).not.toHaveAttribute("data-sure");
    rerender(view({ matches: [{ ...ana, sure: true }] }));
    expect(region).toHaveTextContent(/^This is here already/);
    expect(region).toHaveAttribute("data-tone", "warning");
    expect(region).toHaveAttribute("data-sure");
  });

  it("shows what the page knows of an entry, and makes a button of none by itself", () => {
    const { container } = render(view({ matches: [{ ...ana, detail: "Customer 14" }, ben] }));
    const under = [...container.querySelectorAll("[data-slot=item-description]")];
    expect(under.map((text) => [...text.children].map((line) => line.textContent))).toEqual([
      ["Customer 14", "same phone number"],
      ["same name"],
    ]);
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "It is a new one",
    ]);
  });

  it("keeps dismissed ones away and brings back for a new one", async () => {
    const onDismiss = vi.fn();
    const form = (matches: DoubleEntry[]) => (
      <form>
        <input aria-label="Phone" />
        {view({ matches, onDismiss })}
      </form>
    );
    const { rerender } = render(form([ana]));
    await userEvent.click(screen.getByRole("button", { name: "It is a new one" }));
    expect(onDismiss).toHaveBeenCalledWith(["1"]);
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(screen.queryByRole("region")).toBeNull();
    rerender(form([ana]));
    expect(screen.queryByRole("region")).toBeNull();
    rerender(form([ana, ben]));
    expect(screen.getByRole("region")).toHaveTextContent("Ben Okoro");
    expect(screen.getByRole("region")).not.toHaveTextContent("Ana Silva");
  });

  it("leaves the focus where it is when the page keeps the notice", async () => {
    render(
      <>
        <input aria-label="Phone" />
        {view({ dismissed: [] })}
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "It is a new one" }));
    expect(screen.getByRole("button", { name: "It is a new one" })).toHaveFocus();
  });

  it("goes to what comes after it when nothing stands before", async () => {
    render(
      <form>
        {view({})}
        <button type="submit">Save</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "It is a new one" }));
    expect(screen.getByRole("button", { name: "Save" })).toHaveFocus();
  });

  it("goes back to the field when the entry with the focus goes and others stay", () => {
    const linked = { ...ben, href: "/b" };
    const form = (matches: DoubleEntry[]) => (
      <form>
        <input aria-label="Phone" />
        {view({ matches })}
      </form>
    );
    const { rerender } = render(form([ana, linked]));
    screen.getByRole("link", { name: "Ben Okoro" }).focus();
    rerender(form([ana]));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("opens an entry, with a link or without", async () => {
    const onOpen = vi.fn((_: DoubleEntry, event: { preventDefault: () => void }) =>
      event.preventDefault(),
    );
    render(view({ matches: [ana, ben], onOpen }));
    await userEvent.click(screen.getByRole("link", { name: "Ana Silva" }));
    await userEvent.click(screen.getByRole("button", { name: "Ben Okoro" }));
    expect(onOpen.mock.calls.map(([entry]) => entry)).toEqual([ana, ben]);
  });

  it("writes what is alike as a list of the reader's language, and no word that can't be changed", () => {
    const alike = ["A", "B"];
    const { rerender } = render(view({ matches: [{ ...ana, alike }] }));
    expect(screen.getByText("A, B")).toBeInTheDocument();
    const labels = { sure: "Schon da", region: "Doppelt", dismiss: "Neu" };
    rerender(view({ matches: [{ ...ana, alike, sure: true }], locale: "ar", labels }));
    expect(screen.getByRole("region")).toHaveTextContent(/^Schon daAna SilvaA،? و?BNeu$/);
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

    it("waits with the first letter too, and looks at once for what is there from the start", async () => {
      const find = vi.fn(async () => []);
      const { rerender } = render(<DoubleEntryWarning find={find} watch="" />);
      rerender(<DoubleEntryWarning find={find} watch="a" />);
      await passTime(399);
      expect(find).not.toHaveBeenCalled();
      await passTime(1);
      expect(find).toHaveBeenCalledTimes(1);
      render(<DoubleEntryWarning find={find} watch="Ana" />);
      await passTime(1);
      expect(find).toHaveBeenCalledTimes(2);
    });

    it("seeks once for what is typed in one go, and nothing where the page has matches", async () => {
      const find = vi.fn(async () => [ben]);
      const at = (watch: string | null, matches?: DoubleEntry[]) => (
        <DoubleEntryWarning find={find} watch={watch} matches={matches} />
      );
      const { rerender } = render(at(null));
      for (const watch of ["a", "an", "ana"]) rerender(at(watch));
      await passTime(500);
      expect(find).toHaveBeenCalledTimes(1);
      rerender(at("anas", [ana]));
      await passTime(500);
      expect(find).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("region")).toHaveTextContent("Ana Silva");
      rerender(at(null));
      await passTime(500);
      expect(find).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("region")).toBeNull();
    });

    it.each(["rejects", "throws"])("shows nothing of the text before when find %s", async (how) => {
      let find = async (): Promise<DoubleEntry[]> => [ana];
      const at = (watch: string) => <DoubleEntryWarning find={() => find()} watch={watch} />;
      const { rerender } = render(at("a"));
      await passTime(1);
      expect(screen.getByRole("region")).toHaveTextContent("Ana Silva");
      find = () => {
        if (how === "throws") throw new Error("x");
        return Promise.reject(new Error("x"));
      };
      rerender(at("ab"));
      await passTime(400);
      expect(screen.queryByRole("region")).toBeNull();
    });

    it("shows nothing once the field is empty, also when an answer is on its way", async () => {
      let answer: (entries: DoubleEntry[]) => void = () => {};
      const find = () => new Promise<DoubleEntry[]>((done) => (answer = done));
      const { rerender } = render(<DoubleEntryWarning find={find} watch="a" />);
      await passTime(1);
      await act(async () => answer([ana]));
      expect(screen.getByRole("region")).toBeInTheDocument();
      rerender(<DoubleEntryWarning find={find} watch="ab" />);
      await passTime(400);
      rerender(<DoubleEntryWarning find={find} watch="" />);
      expect(screen.queryByRole("region")).toBeNull();
      await act(async () => answer([ana]));
      expect(screen.queryByRole("region")).toBeNull();
    });

    it("says that it surely is here, also when that comes later", async () => {
      const { rerender } = render(view({}));
      await passTime(200);
      expect(said()).toBe("1 entry looks like this one");
      rerender(view({ matches: [{ ...ana, sure: true }] }));
      await passTime(200);
      expect(said()).toBe("This is here already");
    });

    it("announces a set once, and nothing where nothing is", async () => {
      const { rerender } = render(view({ matches: [] }));
      await passTime(200);
      expect(said()).toBe("");
      rerender(view({ matches: [ana, ben] }));
      await passTime(200);
      expect(said()).toBe("2 entries look like this one");
      rerender(view({}));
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
      // Gone, back, and gone again: a whole second once more.
      rerender(view({}));
      rerender(view({ matches: [] }));
      await passTime(500);
      rerender(view({}));
      await passTime(100);
      rerender(view({ matches: [] }));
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
