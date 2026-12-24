import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, Fragment } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import {
  ProcessStep,
  ProcessStepContent,
  ProcessStepMeta,
  type ProcessStepStatus,
  ProcessSteps,
  type ProcessStepsProps,
  ProcessStepsSummary,
  ProcessStepTitle,
} from "./process-steps.js";

afterEach(() => vi.useRealTimers());

const names = ["Fetch", "Build", "Test", "Publish"];

function Job({
  states,
  withLogs = false,
  ...props
}: ProcessStepsProps & { states: ProcessStepStatus[]; withLogs?: boolean }) {
  return (
    <ProcessSteps label="Deploy" locale="en-US" {...props}>
      <ProcessStepsSummary data-testid="summary" />
      {states.map((status, i) => (
        <ProcessStep key={names[i] ?? i} status={status}>
          <ProcessStepTitle>{names[i] ?? `Step ${i + 1}`}</ProcessStepTitle>
          {withLogs && <ProcessStepContent>Log of {names[i]}</ProcessStepContent>}
        </ProcessStep>
      ))}
    </ProcessSteps>
  );
}

/** A component of an app's own. It passes its status on. */
const Own = ({ status, name }: { status: ProcessStepStatus; name: string }) => (
  <ProcessStep status={status}>
    <ProcessStepTitle>{name}</ProcessStepTitle>
  </ProcessStep>
);

const items = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => item.querySelector("[data-slot=process-step-title]")?.textContent);
const said = () => screen.getAllByRole("status").at(-1);
const summary = () => screen.getByTestId("summary").textContent;

describe("ProcessSteps", () => {
  it("says each state in words, and which one runs", () => {
    render(<Job states={["done", "running", "waiting", "pending"]} />);
    expect(screen.getByRole("list", { name: "Deploy" })).toBeInTheDocument();
    expect(items()).toEqual([
      "Fetch, Done",
      "Build, Running",
      "Test, Waiting for you",
      "Publish, Pending",
    ]);
    const current = screen.getAllByRole("listitem").filter((item) => item.ariaCurrent === "step");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("Build");
    // Nothing to press: it isn't a form.
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says how far a step is, never 100% before its end", () => {
    render(
      <ProcessSteps locale="en-US">
        <ProcessStep status="running" progress={99.7}>
          <ProcessStepTitle>Upload</ProcessStepTitle>
        </ProcessStep>
      </ProcessSteps>,
    );
    expect(items()).toEqual(["Upload, Running, 99%"]);
  });

  it("skips what comes after a failure or a stop, in fragments and in components of the app's too", () => {
    render(
      <ProcessSteps>
        <Own status="done" name="Fetch" />
        <Fragment key="middle">
          <Own status="error" name="Build" />
          <Own status="pending" name="Test" />
        </Fragment>
        <Own status="pending" name="Publish" />
      </ProcessSteps>,
    );
    expect(items()).toEqual(["Fetch, Done", "Build, Failed", "Test, Skipped", "Publish, Skipped"]);
  });

  it.runIf(hasServerComponents)("names a step that a server component hands over", async () => {
    const step = await fromServer(
      <ProcessStep status="running">
        <ProcessStepTitle>Build</ProcessStepTitle>
      </ProcessStep>,
    );
    render(
      <ProcessSteps>
        <ProcessStepsSummary data-testid="summary" />
        {step}
      </ProcessSteps>,
    );
    expect(screen.getByTestId("summary")).toHaveTextContent("Build");
  });

  it("doesn't call a job done that has no steps yet", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<Job states={["running"]} />);
    rerender(<Job states={[]} />);
    expect(summary()).toBe("No steps yet");
    await act(async () => void (await vi.advanceTimersByTimeAsync(700)));
    expect(said()).toBeEmptyDOMElement();
  });

  it("says nothing of how far a step is when that is null", () => {
    render(
      <ProcessSteps>
        <ProcessStep status="running" progress={null}>
          <ProcessStepTitle>Upload</ProcessStepTitle>
        </ProcessStep>
      </ProcessSteps>,
    );
    expect(items()).toEqual(["Upload, Running"]);
  });

  it("takes a word it doesn't know for pending", () => {
    render(<Job states={["queued" as ProcessStepStatus]} />);
    expect(items()).toEqual(["Fetch, Pending"]);
  });

  it.each([
    [["done", "running", "pending"], "Step 2 of 3: Build"],
    [["done", "error", "pending"], "Step 2 of 3 failed: Build"],
    [["running", "waiting", "pending"], "Step 2 of 3 is waiting for you: Build"],
    [["done", "skipped", "done"], "All 3 steps are done"],
    [["pending", "pending"], "Step 1 of 2: Fetch"],
  ] as [ProcessStepStatus[], string][])("sums up %j", (states, text) => {
    render(<Job states={states} />);
    expect(summary()).toBe(text);
  });

  it("announces a failure and the end, but not each step", async () => {
    vi.useFakeTimers();
    const wait = () => act(async () => void (await vi.advanceTimersByTimeAsync(700)));
    const { rerender } = render(<Job states={["running", "pending", "pending"]} />);
    rerender(<Job states={["done", "running", "pending"]} />);
    await wait();
    expect(said()).toBeEmptyDOMElement();
    rerender(<Job states={["done", "error", "pending"]} />);
    await wait();
    expect(said()).toHaveTextContent("Step 2 of 3 failed: Build");
    rerender(<Job states={["done", "running", "pending"]} />);
    await wait();
    expect(said()).toBeEmptyDOMElement();
    rerender(<Job states={["done", "done", "done"]} />);
    await wait();
    expect(said()).toHaveTextContent("All 3 steps are done");
  });

  it("announces each step with announceSteps", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<Job announceSteps states={["running", "pending"]} />);
    rerender(<Job announceSteps states={["done", "running"]} />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(700)));
    expect(said()).toHaveTextContent("Step 2 of 2: Build");
  });

  it("folds the finished steps into one row, and unfolds them", async () => {
    render(<Job foldDone states={["done", "done", "done", "running", "pending"]} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    const fold = screen.getByRole("button", { name: "3 done" });
    await userEvent.click(fold);
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    expect(screen.getByRole("button", { expanded: true })).toHaveFocus();
    // Counted over all of them, folded or not.
    expect(summary()).toBe("Step 4 of 5: Publish");
  });

  it("keeps the focus when the step that has it is folded away", () => {
    const { rerender } = render(<Job withLogs foldDone states={["done", "done", "running"]} />);
    act(() => screen.getByRole("button", { name: /Test/ }).focus());
    rerender(<Job withLogs foldDone states={["done", "done", "done", "running"]} />);
    expect(screen.getByRole("button", { name: "3 done" })).toHaveFocus();
  });

  it("doesn't fold two", () => {
    render(<Job foldDone states={["done", "done", "running"]} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("takes its words", () => {
    render(
      <Job
        states={["done", "running"]}
        labels={{ status: { done: "Fertig" }, summary: ({ step, count }) => `${step}/${count}` }}
      />,
    );
    expect(items()).toEqual(["Fetch, Fertig", "Build, Running"]);
    expect(summary()).toBe("2/2");
  });

  it("draws all of it on a server, with the CSS for a row as it is", () => {
    const html = renderToString(
      <Job orientation="horizontal" states={["done", "error", "pending"]} />,
    );
    expect(html).toContain("Step 2 of 3 failed: Build");
    expect(html).toContain("Skipped");
    const css = /<style[^>]*>(.*?)<\/style>/s.exec(html)?.[1];
    expect(css).toContain("min-width:21rem");
    expect(css).not.toMatch(/&(amp|gt|lt|quot|#)/);
  });

  it("passes on refs and props, and has no violations", async () => {
    const list = createRef<HTMLDivElement>();
    const item = createRef<HTMLLIElement>();
    const { container } = render(
      <ProcessSteps ref={list} className="w-80" label="Import">
        <ProcessStep ref={item} status="error" id="read">
          <ProcessStepTitle>Read the file</ProcessStepTitle>
          <ProcessStepMeta>12 s</ProcessStepMeta>
          <ProcessStepContent>Row 14 has no date.</ProcessStepContent>
        </ProcessStep>
      </ProcessSteps>,
    );
    expect(list.current).toHaveClass("w-80");
    expect(item.current).toHaveAttribute("id", "read");
    await expectNoA11yViolations(container);
  });
});

describe("ProcessStep with content", () => {
  const button = (name: RegExp) => screen.getByRole("button", { name });

  it("is open while it runs, and closes when it is done", () => {
    const { rerender } = render(<Job withLogs states={["running", "pending"]} />);
    expect(button(/Fetch/)).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Log of Fetch")).toBeInTheDocument();
    rerender(<Job withLogs states={["done", "running"]} />);
    expect(button(/Fetch/)).toHaveAttribute("aria-expanded", "false");
    expect(button(/Build/)).toHaveAttribute("aria-expanded", "true");
  });

  it("leaves a step as somebody left it, until it fails", async () => {
    const { rerender } = render(<Job withLogs states={["running", "pending"]} />);
    await userEvent.click(button(/Fetch/));
    rerender(<Job withLogs states={["running", "running"]} />);
    expect(button(/Fetch/)).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button(/Build/));
    await userEvent.click(button(/Build/));
    rerender(<Job withLogs states={["error", "done"]} />);
    expect(button(/Fetch/)).toHaveAttribute("aria-expanded", "true");
    expect(button(/Build/)).toHaveAttribute("aria-expanded", "true");
  });

  it("follows open, and tells only of what somebody did", async () => {
    const onOpenChange = vi.fn();
    const step = (status: ProcessStepStatus) => (
      <ProcessSteps>
        <ProcessStep status={status} open={false} onOpenChange={onOpenChange}>
          <ProcessStepTitle>Build</ProcessStepTitle>
          <ProcessStepContent>Log</ProcessStepContent>
        </ProcessStep>
      </ProcessSteps>
    );
    const { rerender } = render(step("pending"));
    rerender(step("running"));
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.click(button(/Build/));
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(button(/Build/)).toHaveAttribute("aria-expanded", "false");
  });

  it("holds other steps, which say nothing by themselves", async () => {
    vi.useFakeTimers();
    const job = (inner: ProcessStepStatus) => (
      <ProcessSteps label="Checks">
        <ProcessStep status="running">
          <ProcessStepTitle>Test</ProcessStepTitle>
          <ProcessStepContent>
            <ProcessSteps label="Browsers" density="compact">
              <ProcessStep status={inner}>
                <ProcessStepTitle>Firefox</ProcessStepTitle>
              </ProcessStep>
            </ProcessSteps>
          </ProcessStepContent>
        </ProcessStep>
      </ProcessSteps>
    );
    const { rerender } = render(job("running"));
    rerender(job("error"));
    await act(async () => void (await vi.advanceTimersByTimeAsync(700)));
    expect(
      within(screen.getByRole("list", { name: "Browsers" })).getByText("Firefox"),
    ).toBeVisible();
    for (const status of screen.getAllByRole("status")) expect(status).toBeEmptyDOMElement();
  });
});

describe("ProcessStepMeta", () => {
  const start = new Date("2026-12-24T10:00:00Z").getTime();
  const step = (status: ProcessStepStatus, endedAt?: number) => (
    <ProcessSteps locale="en-US">
      <ProcessStep status={status}>
        <ProcessStepTitle>Build</ProcessStepTitle>
        <ProcessStepMeta data-testid="time" startedAt={start} endedAt={endedAt} />
      </ProcessStep>
    </ProcessSteps>
  );
  const time = () => screen.getByTestId("time").firstChild?.textContent;

  it("counts while the step runs, and is right after the tab was away", async () => {
    vi.useFakeTimers({ now: start + 5000 });
    const { rerender } = render(step("running"));
    expect(time()).toBe("5s");
    await act(async () => void (await vi.advanceTimersByTimeAsync(2000)));
    expect(time()).toBe("7s");
    // Asleep: no timer has run, and the clock is ahead.
    vi.setSystemTime(start + 80_000);
    await act(async () => void (await vi.advanceTimersByTimeAsync(1000)));
    expect(time()).toBe("1m 21s");
    rerender(step("done"));
    await act(async () => void (await vi.advanceTimersByTimeAsync(9000)));
    expect(time()).toBe("1m 21s");
  });

  it("is exact with an end, on a server too, and is read in full", () => {
    expect(renderToString(step("done", start + 72_500))).toContain("1m 12s");
    render(step("done", start + 72_500));
    expect(screen.getByTestId("time").lastChild).toHaveTextContent("1 minute 12 seconds");
  });
});
