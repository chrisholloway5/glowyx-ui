import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { RunStatus } from "../../lib/run-status.js";
import {
  Artifact,
  ArtifactActions,
  ArtifactCard,
  ArtifactContent,
  ArtifactCopy,
  ArtifactDownload,
  ArtifactHeader,
  type ArtifactProps,
  ArtifactTab,
  ArtifactTabs,
  ArtifactTitle,
  ArtifactVersions,
} from "./artifact.js";

const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const press = async (element: HTMLElement) => {
  act(() => element.focus());
  fireEvent.click(element, { detail: 1 });
  await pass(50);
};
const tab = (name: string) => screen.getByRole("tab", { name });
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((el) => el.textContent).join("");
const texts = ["First draft", "Second draft", "Third draft", "Fourth draft"];

function Panel(props: Partial<ArtifactProps>) {
  return (
    <Artifact title="Trip plan" kind="Page" {...props}>
      <ArtifactHeader>
        <ArtifactTitle />
        <ArtifactTabs>
          <ArtifactTab value="preview">Preview</ArtifactTab>
          <ArtifactTab value="source">Source</ArtifactTab>
        </ArtifactTabs>
        <ArtifactActions>
          <ArtifactVersions />
          <ArtifactCopy text={(version) => texts[version] ?? ""} />
          <ArtifactDownload
            file={(version) => texts[version] ?? ""}
            fileName={(version) => `trip-${version + 1}.txt`}
          />
        </ArtifactActions>
      </ArtifactHeader>
      <ArtifactContent value="preview">{(version) => <b>{texts[version]}</b>}</ArtifactContent>
      <ArtifactContent value="source">{(version) => <pre>{texts[version]}</pre>}</ArtifactContent>
    </Artifact>
  );
}

/** A chat with a card, and the panel that it opens. */
function Chat({ status = "done" as RunStatus, byItself = false }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <ArtifactCard title="Trip plan" kind="Page" active={open} onClick={() => setOpen(!open)} />
      <button type="button" onClick={() => setTimeout(() => setOpen(true), 100)}>
        Ask
      </button>
      {(open || byItself) && <Panel status={status} onClose={() => setOpen(false)} />}
    </div>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Artifact", () => {
  it("is a region with the name of its title", () => {
    render(<Panel />);
    const region = screen.getByRole("region", { name: "Trip plan" });
    expect(within(region).getByRole("heading", { level: 2 })).toHaveAttribute("title", "Trip plan");
    expect(region).toHaveTextContent("Page");
  });

  it("shows the source while it is written, and the preview once it is done", async () => {
    const { rerender } = render(<Panel status="running" />);
    expect(tab("Source")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("First draft").tagName).toBe("PRE");
    rerender(<Panel status="done" />);
    await pass(50);
    expect(tab("Preview")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("First draft").tagName).toBe("B");
  });

  it("doesn't draw the preview while it is written, even when it is chosen", async () => {
    const onViewChange = vi.fn();
    const { rerender } = render(<Panel status="running" onViewChange={onViewChange} />);
    await press(tab("Preview"));
    expect(onViewChange).toHaveBeenCalledExactlyOnceWith("preview");
    expect(screen.queryByText("First draft")).toBeNull();
    expect(screen.getByText("The preview comes when it is finished.")).toBeInTheDocument();
    rerender(<Panel status="done" onViewChange={onViewChange} />);
    expect(screen.getByText("First draft").tagName).toBe("B");
  });

  it("keeps the view that was chosen for the next version", async () => {
    const { rerender } = render(<Panel />);
    await press(tab("Source"));
    rerender(<Panel versions={2} status="running" />);
    expect(screen.getByText("Second draft").tagName).toBe("PRE");
    rerender(<Panel versions={2} />);
    expect(tab("Source")).toHaveAttribute("aria-selected", "true");
  });

  it("goes along with a new version, and stays at an old one that is looked at", async () => {
    const onVersionChange = vi.fn();
    const { rerender } = render(<Panel versions={2} onVersionChange={onVersionChange} />);
    expect(screen.getByText("Second draft")).toBeInTheDocument();
    rerender(<Panel versions={3} onVersionChange={onVersionChange} />);
    expect(screen.getByText("Third draft")).toBeInTheDocument();
    await press(button("Previous version"));
    expect(onVersionChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByText("This is version 2 of 3.")).toBeInTheDocument();
    expect(button("Back to the latest")).toBeInTheDocument();
    rerender(<Panel versions={4} status="running" onVersionChange={onVersionChange} />);
    // An old version is whole, so it has its preview.
    expect(screen.getByText("Second draft").tagName).toBe("B");
    await press(button(/^Back to the latest ?, a new one has come$/));
    expect(screen.getByText("Fourth draft")).toBeInTheDocument();
    expect(onVersionChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("heading", { name: "Trip plan" })).toHaveFocus();
    expect(screen.queryByText(/This is version/)).toBeNull();
  });

  it("copies and saves the version on the screen", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", Object.assign(navigator, { clipboard: { writeText } }));
    const files: Blob[] = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation((file) => {
      files.push(file as Blob);
      return "blob:x";
    });
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    render(<Panel versions={3} />);
    await press(button("Previous version"));
    await press(button("Copy"));
    expect(writeText).toHaveBeenCalledExactlyOnceWith("Second draft");
    await press(button("Download"));
    expect(names).toEqual(["trip-2.txt"]);
    expect(files[0]?.size).toBe("Second draft".length);
  });

  it("restores an old version and goes to the latest", async () => {
    const onRestore = vi.fn();
    render(<Panel versions={3} defaultView="preview" onRestore={onRestore} />);
    expect(screen.queryByRole("button", { name: "Restore" })).toBeNull();
    await press(button("Previous version"));
    await press(button("Restore"));
    expect(onRestore).toHaveBeenCalledExactlyOnceWith(1);
    expect(screen.getByText("Third draft")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Trip plan" })).toHaveFocus();
  });

  it("keeps the last whole version when the next one breaks off", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<Panel versions={3} status="running" onRetry={onRetry} />);
    rerender(<Panel versions={3} status="error" onRetry={onRetry} />);
    await pass(50);
    expect(screen.getByText("Second draft").tagName).toBe("B");
    expect(screen.getByText(/The last change didn't get finished/)).toBeInTheDocument();
    await pass(700);
    expect(said()).toContain("The last change didn't get finished");
    await press(button("Next version"));
    expect(screen.getByText("Third draft")).toBeInTheDocument();
    expect(screen.getByText("This didn't get finished.")).toBeInTheDocument();
    await press(button("Try again"));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Second draft")).toBeInTheDocument();
  });

  it("shows what there is when the first one breaks off", () => {
    render(<Panel status="error" />);
    expect(screen.getByText("First draft")).toBeInTheDocument();
    expect(screen.getByText("This didn't get finished.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("gets the focus from its card, and gives it back when it is closed", async () => {
    render(<Chat />);
    await press(button(/Trip plan/));
    expect(screen.getByRole("heading", { name: "Trip plan" })).toHaveFocus();
    expect(button(/Trip plan/)).toHaveAttribute("aria-expanded", "true");
    await pass(700);
    expect(said()).toBe("");
    await press(button("Close"));
    expect(screen.queryByRole("region")).toBeNull();
    expect(button(/Trip plan/)).toHaveFocus();
  });

  it("gets it in Safari too, where a click gives a button no focus", async () => {
    render(<Chat />);
    fireEvent.click(button(/Trip plan/), { detail: 1 });
    expect(screen.getByRole("heading", { name: "Trip plan" })).toHaveFocus();
  });

  it("leaves the focus when it opens by itself, and says so once", async () => {
    render(
      <StrictMode>
        <Chat />
      </StrictMode>,
    );
    await press(button("Ask"));
    await pass(100);
    expect(screen.getByRole("region", { name: "Trip plan" })).toBeInTheDocument();
    expect(button("Ask")).toHaveFocus();
    await pass(700);
    expect(said()).toBe("Trip plan opened beside the chat");
    // Nobody pressed a card, and still the focus must go somewhere.
    await press(button("Close"));
    expect(button(/Trip plan/)).toHaveFocus();
  });

  it("isn't opened by the press that closed it before", async () => {
    render(<Chat />);
    await press(button(/Trip plan/));
    await press(button(/Trip plan/));
    expect(screen.queryByRole("region")).toBeNull();
    await press(button("Ask"));
    await pass(100);
    expect(button("Ask")).toHaveFocus();
  });

  it("says nothing when it was in the page from the start", async () => {
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(<Panel />);
    const errors = vi.spyOn(console, "error");
    const root = await act(async () => hydrateRoot(box, <Panel />));
    await pass(700);
    expect(said()).toBe("");
    expect(errors).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
  });

  it("needs no tabs, and shows such content while it is written", () => {
    const warned = vi.spyOn(console, "error");
    const { rerender } = render(
      <Artifact title="Letter" status="running">
        <ArtifactHeader>
          <ArtifactTitle level={3} />
        </ArtifactHeader>
        <ArtifactContent>Dear all</ArtifactContent>
      </Artifact>,
    );
    expect(screen.getByRole("group", { name: "Letter" })).toHaveTextContent("Dear all");
    expect(screen.getByRole("group", { name: "Letter" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
    rerender(
      <Artifact title="Letter" status="running">
        <ArtifactContent live={false}>Dear all</ArtifactContent>
      </Artifact>,
    );
    expect(screen.queryByText("Dear all")).toBeNull();
    expect(warned).not.toHaveBeenCalled();
  });

  it("hands the focus from the source to the preview when that takes its place", async () => {
    const { rerender } = render(<Panel status="running" />);
    act(() => screen.getByRole("tabpanel").focus());
    rerender(<Panel status="done" />);
    await pass(50);
    expect(screen.getByRole("tabpanel", { name: "Preview" })).toHaveFocus();
    // Nobody is taken away from elsewhere.
    act(() => button("Copy").focus());
    rerender(<Panel status="running" />);
    await pass(50);
    expect(button("Copy")).toHaveFocus();
  });

  it("finds each view where it was left", async () => {
    render(<Panel />);
    const panel = () => screen.getByRole("tabpanel");
    panel().scrollTop = 120;
    fireEvent.scroll(panel());
    await press(tab("Source"));
    expect(panel().scrollTop).toBe(0);
    await press(tab("Preview"));
    expect(panel().scrollTop).toBe(120);
  });

  it("takes other words, a ref, a class and props", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Artifact
        ref={ref}
        title="Brief"
        id="letter"
        className="extra"
        status="running"
        labels={{ waiting: "Kommt gleich" }}
        view="preview"
      >
        <ArtifactContent live={false}>Hallo</ArtifactContent>
      </Artifact>,
    );
    expect(ref.current).toHaveAttribute("id", "letter");
    expect(ref.current).toHaveClass("extra");
    expect(ref.current).toHaveAttribute("data-status", "running");
    expect(screen.getByText("Kommt gleich")).toBeInTheDocument();
  });

  it("says which part stands outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ArtifactTitle />)).toThrow("ArtifactTitle must be used inside Artifact");
  });

  it("has no accessibility faults", async () => {
    vi.useRealTimers();
    const { container } = render(<Panel versions={3} version={0} onRestore={() => {}} />);
    await expectNoA11yViolations(container);
  });
});

describe("ArtifactCard", () => {
  it("says what it is, and which version", () => {
    render(<ArtifactCard title="Trip plan" kind="Document" version={2} />);
    expect(button(/^Trip plan ?Document, version 2$/)).toHaveAttribute("type", "button");
  });

  it("counts lines while it is written, and leaves them out of its name", () => {
    render(<ArtifactCard title="Trip plan" kind="Document" status="running" lines={48} />);
    expect(button(/^Trip plan ?Writing$/)).toHaveTextContent("Writing, 48 lines");
  });

  it("says that it broke off", () => {
    render(<ArtifactCard title="Trip plan" kind="Document" status="error" />);
    expect(button(/^Trip plan ?Document, Not finished$/)).toBeInTheDocument();
  });
});
