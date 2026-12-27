import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TaskTray,
  TaskTrayHeader,
  TaskTrayItem,
  type TaskTrayProps,
  TaskTrayProvider,
  type TaskTrayProviderProps,
  type TaskTrayRunContext,
  type UseTaskTrayReturn,
  useTaskTray,
} from "./task-tray.js";

let tray: UseTaskTrayReturn;
let renders = 0;

/** Lends the test what a component would have. */
function Caller() {
  tray = useTaskTray();
  renders += 1;
  return null;
}

function show(props: TaskTrayProps = {}, provider: Omit<TaskTrayProviderProps, "children"> = {}) {
  return render(
    <TaskTrayProvider {...provider}>
      <button type="button">Page</button>
      <Caller />
      <TaskTray {...props} />
    </TaskTrayProvider>,
  );
}

/** Work that ends when the test says so. */
function job() {
  let context: TaskTrayRunContext | undefined;
  let end: { resolve: (value: string) => void; reject: (error: unknown) => void } | undefined;
  const work = vi.fn((given: TaskTrayRunContext) => {
    context = given;
    return new Promise<string>((resolve, reject) => {
      end = { resolve, reject };
    });
  });
  return {
    work,
    signal: () => context?.signal,
    progress: (value: number | null) => act(async () => context?.onProgress(value)),
    done: (value = "done") => act(async () => end?.resolve(value)),
    fail: (message = "The connection was lost") => act(async () => end?.reject(new Error(message))),
  };
}

function Page({
  work,
  onDone,
}: {
  work: (context: TaskTrayRunContext) => Promise<string>;
  onDone: () => void;
}) {
  const { run } = useTaskTray();
  return (
    <button type="button" onClick={() => run({ title: "a.pdf" }, work, { onDone })}>
      Upload
    </button>
  );
}

function Owner() {
  const [open, setOpen] = useState(false);
  return (
    <TaskTray
      open={open}
      onOpenChange={setOpen}
      header={
        <TaskTrayHeader>
          <button type="button">Pause all</button>
        </TaskTrayHeader>
      }
      labels={{ working: ({ active }) => `${active} aktiv` }}
    />
  );
}

const pass = (time: number) => act(async () => vi.advanceTimersByTimeAsync(time));
const region = () => screen.queryByRole("region", { name: "Tasks" });
const head = () => document.querySelector<HTMLElement>("[data-slot=task-tray-toggle]");
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const rows = () => [...document.querySelectorAll<HTMLElement>("[data-task]")];
const states = () => rows().map((row) => row.dataset.status);
const said = () => document.querySelector("[data-slot=task-tray-announcer]")?.textContent;
const press = (name: string | RegExp) => act(async () => fireEvent.click(button(name)));

beforeEach(() => {
  vi.useFakeTimers();
  renders = 0;
});
afterEach(() => {
  vi.useRealTimers();
});

describe("TaskTray", () => {
  it("comes with the first task, and takes no focus", async () => {
    show();
    expect(region()).toBeNull();
    button("Page").focus();
    const report = job();
    await act(async () => void tray.run({ title: "report.pdf", detail: "2 MB" }, report.work));
    expect(region()).not.toBeNull();
    expect(button("Page")).toHaveFocus();
    expect(head()).toHaveTextContent("report.pdf");
    expect(head()).toHaveAttribute("aria-expanded", "true");
    const bar = within(rows()[0] as HTMLElement).getByRole("progressbar", { name: "report.pdf" });
    expect(bar).not.toHaveAttribute("aria-valuenow");
    await report.progress(41.7);
    expect(bar).toHaveAttribute("aria-valuenow", "41");
    expect(rows()[0]).toHaveTextContent("41%");
  });

  it("goes on when the page that started it is gone", async () => {
    const report = job();
    const onDone = vi.fn();
    const app = (page: boolean) => (
      <TaskTrayProvider>
        {page && <Page work={report.work} onDone={onDone} />}
        <TaskTray />
      </TaskTrayProvider>
    );
    const { rerender } = render(app(true));
    await press("Upload");
    rerender(app(false));
    expect(report.signal()?.aborted).toBe(false);
    await report.done("saved");
    expect(onDone).toHaveBeenCalledWith("saved");
    expect(states()).toEqual(["done"]);
  });

  it("runs at most three at once, and the others in their order", async () => {
    show();
    const jobs = Array.from({ length: 5 }, job);
    await act(async () => {
      for (const [i, { work }] of jobs.entries()) {
        tray.run({ title: `${i}.pdf`, group: "Uploading" }, work);
      }
    });
    const begun = () => jobs.map(({ work }) => work.mock.calls.length);
    expect(begun()).toEqual([1, 1, 1, 0, 0]);
    expect(head()).toHaveTextContent("Uploading 1 of 5");
    await jobs[1]?.done();
    expect(begun()).toEqual([1, 1, 1, 1, 0]);
    expect(head()).toHaveTextContent("Uploading 2 of 5");
    await jobs[0]?.fail();
    expect(begun()).toEqual([1, 1, 1, 1, 1]);
    expect(states()).toEqual(["failed", "running", "running", "running", "done"]);
  });

  it("takes another number, also while they run", async () => {
    const jobs = Array.from({ length: 4 }, job);
    const app = (concurrency: number) => (
      <TaskTrayProvider concurrency={concurrency}>
        <Caller />
      </TaskTrayProvider>
    );
    const { rerender } = render(app(1));
    await act(async () => {
      for (const { work } of jobs) tray.run({ title: "a" }, work);
    });
    expect(tray.tasks.filter(({ status }) => status === "running")).toHaveLength(1);
    await act(async () => rerender(app(3)));
    expect(tray.tasks.filter(({ status }) => status === "running")).toHaveLength(3);
  });

  it("stays open when one has failed, and tries it again", async () => {
    show();
    const report = job();
    let answer: unknown;
    await act(async () => {
      tray.run({ title: "report.pdf" }, report.work).then((result) => {
        answer = result;
      });
    });
    await report.fail();
    expect(rows()[0]).toHaveTextContent("The connection was lost");
    expect(head()).toHaveTextContent("1 failed");
    await pass(60_000);
    expect(head()).toHaveAttribute("aria-expanded", "true");
    expect(answer).toBeUndefined();

    const again = button("Try again report.pdf");
    again.focus();
    await act(async () => {
      fireEvent.click(again);
      fireEvent.click(again);
    });
    expect(report.work).toHaveBeenCalledTimes(2);
    // The button is gone, and the focus still in its row.
    expect(button("Cancel report.pdf")).toHaveFocus();
    await report.done("second try");
    expect(answer).toBe("second try");
    expect(states()).toEqual(["done"]);
  });

  it("hears nothing more from a try that has failed", async () => {
    show();
    const report = job();
    let late: TaskTrayRunContext | undefined;
    const work = vi.fn((context: TaskTrayRunContext) => {
      late ??= context;
      return report.work(context);
    });
    await act(async () => void tray.run({ title: "report.pdf" }, work));
    await report.fail();
    await press("Try again report.pdf");
    await act(async () => late?.onProgress(90));
    expect(rows()[0]).not.toHaveTextContent("90%");
    await report.progress(20);
    expect(rows()[0]).toHaveTextContent("20%");
  });

  it("rejects at once when nobody can try again", async () => {
    show();
    const report = job();
    const caught = vi.fn();
    await act(async () => {
      tray.run({ title: "report.pdf" }, report.work, { retry: false }).catch(caught);
    });
    await report.fail("No room left");
    expect(caught.mock.calls[0]?.[0]).toMatchObject({ message: "No room left" });
    expect(screen.queryByRole("button", { name: /Try again/ })).toBeNull();
  });

  it("aborts a canceled task, closes its row and gives the next one its turn", async () => {
    show({}, { concurrency: 1 });
    const [first, second] = [job(), job()];
    const caught = vi.fn();
    await act(async () => {
      tray.run({ title: "a.pdf" }, first.work).catch(caught);
      tray.run({ title: "b.pdf" }, second.work);
    });
    const cross = button("Cancel a.pdf");
    cross.focus();
    await act(async () => fireEvent.click(cross));
    expect(first.signal()?.aborted).toBe(true);
    expect(caught.mock.calls[0]?.[0]).toMatchObject({ name: "AbortError" });
    expect(rows()).toHaveLength(1);
    expect(second.work).toHaveBeenCalledTimes(1);
    expect(button("Cancel b.pdf")).toHaveFocus();
    // What it still says comes too late.
    await first.done();
    expect(states()).toEqual(["running"]);
  });

  it("never begins a task that was canceled while it waited", async () => {
    show({}, { concurrency: 1 });
    const [first, second] = [job(), job()];
    await act(async () => {
      tray.run({ title: "a.pdf" }, first.work);
      tray.run({ title: "b.pdf" }, second.work);
    });
    await press("Cancel b.pdf");
    await first.done();
    expect(second.work).not.toHaveBeenCalled();
  });

  it("asks before it is closed while something runs, and stops only what can be", async () => {
    show();
    const [free, bound] = [job(), job()];
    button("Page").focus();
    await act(async () => {
      tray.run({ title: "a.pdf" }, free.work);
      tray.run({ title: "b.pdf" }, bound.work, { cancelable: false });
      tray.add({ title: "c.pdf", status: "done" });
    });
    expect(screen.queryByRole("button", { name: "Cancel b.pdf" })).toBeNull();
    await press("Close");
    expect(screen.getByRole("alertdialog", { name: "Stop this task?" })).toBeInTheDocument();
    await press("Keep going");
    await pass(500);
    expect(free.signal()?.aborted).toBe(false);
    await press("Close");
    await press("Stop");
    await pass(500);
    expect(free.signal()?.aborted).toBe(true);
    expect(bound.signal()?.aborted).toBe(false);
    expect(tray.tasks.map(({ title }) => title)).toEqual(["b.pdf"]);
    expect(head()).toHaveAttribute("aria-expanded", "false");
    await bound.done();
    await press("Close");
    expect(region()).toBeNull();
  });

  it("begins nothing that waits when all is stopped", async () => {
    show({}, { concurrency: 1 });
    const [first, second, third] = [job(), job(), job()];
    await act(async () => {
      tray.run({ title: "a.pdf" }, first.work);
      tray.run({ title: "b.pdf" }, second.work);
      tray.run({ title: "c.pdf" }, third.work);
    });
    await press("Close");
    await press("Stop");
    await pass(500);
    expect(first.signal()?.aborted).toBe(true);
    expect(second.work).not.toHaveBeenCalled();
    expect(third.work).not.toHaveBeenCalled();
  });

  it("asks no longer once there is nothing left to stop", async () => {
    show();
    const report = job();
    await act(async () => void tray.run({ title: "a.pdf" }, report.work));
    await press("Close");
    await report.done();
    expect(screen.queryByText("Stop 0 tasks?")).toBeNull();
    await pass(500);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    // Nor does it come back for the next one.
    await act(async () => void tray.add({ title: "b.pdf", onCancel: () => {} }));
    await pass(500);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("gives the focus back when it goes", async () => {
    show();
    await act(async () => void tray.add({ title: "c.pdf", status: "done" }));
    const page = button("Page");
    const close = button("Close");
    page.focus();
    close.focus();
    fireEvent.focusIn(close, { relatedTarget: page });
    await act(async () => fireEvent.click(close));
    expect(region()).toBeNull();
    expect(page).toHaveFocus();
  });

  it("folds five seconds after all is done, but not under the pointer or the focus", async () => {
    const onOpenChange = vi.fn();
    show({ onOpenChange });
    const report = job();
    await act(async () => void tray.run({ title: "report.pdf" }, report.work));
    await report.done();
    expect(head()).toHaveTextContent("report.pdf done");
    button("Remove report.pdf").focus();
    await pass(8000);
    expect(head()).toHaveAttribute("aria-expanded", "true");
    button("Page").focus();
    await pass(1000);
    expect(head()).toHaveAttribute("aria-expanded", "false");
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    await act(async () => fireEvent.click(head() as HTMLElement));
    expect(rows()).toHaveLength(1);
  });

  it("says once that forty files are done, and never a percentage", async () => {
    show();
    const jobs = Array.from({ length: 40 }, job);
    const heard: string[] = [];
    const announcer = document.querySelector("[data-slot=announcer]") as HTMLElement;
    const watch = new MutationObserver(() => {
      if (announcer.textContent) heard.push(announcer.textContent);
    });
    watch.observe(announcer, { childList: true, characterData: true, subtree: true });
    await act(async () => {
      for (const [i, { work }] of jobs.entries()) tray.run({ title: `${i}.pdf` }, work);
    });
    await pass(1000);
    for (const each of jobs) {
      await each.progress(50);
      await each.done();
      await pass(100);
    }
    await pass(3000);
    watch.disconnect();
    expect(heard).toEqual(["40 tasks started", "All 40 done"]);
    // More than ten are one row.
    expect(rows()).toHaveLength(0);
    await press("40 done");
    expect(rows()).toHaveLength(40);
  });

  it("says each failure with its title", async () => {
    show();
    const [good, bad] = [job(), job()];
    await act(async () => {
      tray.run({ title: "a.pdf" }, good.work);
      tray.run({ title: "b.pdf" }, bad.work);
    });
    await pass(1000);
    await bad.fail();
    await pass(500);
    expect(said()).toBe("b.pdf failed: The connection was lost");
    await good.done();
    await pass(600);
    expect(said()).toBe("1 failed, 1 done");
  });

  it("follows what a server reports", async () => {
    show();
    const onCancel = vi.fn();
    await act(async () => {
      tray.add({ id: "x", title: "Export", progress: 10, onCancel });
      tray.add({ id: "x", title: "Export", progress: 20, onCancel });
    });
    expect(rows()).toHaveLength(1);
    await press("Cancel Export");
    expect(onCancel).toHaveBeenCalledTimes(1);
    const open = vi.fn();
    await act(async () =>
      tray.update("x", { status: "done", action: { label: "Download", onClick: open } }),
    );
    await press("Download Export");
    expect(open).toHaveBeenCalledTimes(1);
    await act(async () => tray.update("gone", { status: "done" }));
    await act(async () => tray.clearDone());
    expect(region()).toBeNull();
  });

  it("counts a new round once the last is over", async () => {
    show();
    await act(async () => {
      tray.add({ title: "a", status: "done" });
      tray.add({ title: "b", group: "Copying" });
      tray.add({ title: "c", group: "Copying" });
    });
    expect(head()).toHaveTextContent("Copying 1 of 2");
  });

  it("draws only the row for a step of progress", async () => {
    show();
    const report = job();
    await act(async () => void tray.run({ title: "report.pdf" }, report.work));
    const before = renders;
    await report.progress(10);
    await report.progress(20);
    await report.progress(Number.NaN);
    expect(renders).toBe(before);
    expect(screen.getAllByRole("progressbar", { name: "report.pdf" })[1]).not.toHaveAttribute(
      "aria-valuenow",
    );
  });

  it("asks before the tab is closed only while its own work runs", async () => {
    show();
    const leave = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    await act(async () => void tray.add({ title: "Export" }));
    expect(leave()).toBe(false);
    const report = job();
    await act(async () => void tray.run({ title: "report.pdf" }, report.work));
    expect(leave()).toBe(true);
    await report.done();
    expect(leave()).toBe(false);
  });

  it("follows its owner, and takes a head of your own", async () => {
    render(
      <StrictMode>
        <TaskTrayProvider>
          <Caller />
          <Owner />
        </TaskTrayProvider>
      </StrictMode>,
    );
    await act(async () => void tray.add({ title: "a" }));
    expect(rows()).toHaveLength(0);
    expect(button("Pause all")).toBeInTheDocument();
    await press("1 aktiv");
    expect(rows()).toHaveLength(1);
  });

  it("draws one row alone", () => {
    render(
      <ul>
        <TaskTrayItem
          className="mine"
          task={{ id: "a", title: "a.pdf", status: "paused", progress: 30, onCancel: () => {} }}
        />
      </ul>,
    );
    const row = screen.getByRole("listitem");
    expect(row).toHaveClass("mine");
    expect(within(row).getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Paused");
  });

  it("says what is missing", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TaskTray />)).toThrow("needs a TaskTrayProvider");
    quiet.mockRestore();
  });
});
