import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { StatusButton, type StatusButtonProps, type StatusButtonStatus } from "./status-button.js";

const button = () => screen.getByRole("button");
const spoken = (role: "status" | "alert" = "status") =>
  document.querySelector(`[data-slot=status-button-messages] > [role=${role}]`)?.textContent;
/** In steps, since a timer that a render sets begins only when `act` ends. */
const wait = async (ms: number) => {
  for (let gone = 0; gone < ms; ) {
    const step = gone < 3000 ? Math.min(100, ms - gone) : ms - gone;
    await act(async () => void (await vi.advanceTimersByTimeAsync(step)));
    gone += step;
  }
};
/** The status that the button shows, by its words and not by its attribute. */
const shows = () =>
  button()
    .querySelector("[data-slot=status-button-label]:not([aria-hidden])")
    ?.getAttribute("data-status");

/** Requests that the test ends when it likes, in any order. */
function requests() {
  const ends: { resolve: () => void; reject: (reason: unknown) => void }[] = [];
  const start = vi.fn(
    () => new Promise<void>((resolve, reject) => void ends.push({ resolve, reject })),
  );
  return {
    start,
    resolve: (i: number) => act(async () => ends[i]?.resolve()),
    reject: (i: number, reason: unknown) => act(async () => ends[i]?.reject(reason)),
  };
}

const element = (props: Omit<StatusButtonProps, "ref"> = {}) => (
  <StatusButton
    pendingLabel="Saving"
    successLabel="Saved"
    errorLabel="Not saved, try again"
    {...props}
  >
    Save
  </StatusButton>
);

function Kept() {
  const [status, setStatus] = useState<StatusButtonStatus>("idle");
  return (
    <>
      {element({ action: () => {}, status, onStatusChange: setStatus })}
      <output>{status}</output>
    </>
  );
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("with an action", () => {
  it("runs once for two presses, and keeps the focus until it is done", async () => {
    const { start, resolve } = requests();
    render(element({ action: start }));
    act(() => button().focus());
    act(() => {
      button().click();
      button().click();
    });
    await wait(300);
    fireEvent.click(button());
    expect(start).toHaveBeenCalledOnce();
    expect(button()).toHaveFocus();
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(button()).not.toHaveAttribute("disabled");
    expect(button()).toHaveAccessibleName("Saving");
    await resolve(0);
    await wait(400);
    expect(button()).toHaveFocus();
    expect(button()).toHaveAccessibleName("Saved");
    expect(button()).not.toHaveAttribute("aria-disabled");
  });

  it("shows no spinner for work of 100 ms, and one for at least 400 ms once it is there", async () => {
    const { start, resolve } = requests();
    render(element({ action: start }));
    fireEvent.click(button());
    await wait(100);
    expect(shows()).toBe("idle");
    await resolve(0);
    expect(shows()).toBe("success");

    fireEvent.click(button());
    await wait(210);
    expect(shows()).toBe("pending");
    await resolve(1);
    await wait(300);
    expect(shows()).toBe("pending");
    // Not yet either: people would press what they can't see.
    fireEvent.click(button());
    expect(start).toHaveBeenCalledTimes(2);
    await wait(100);
    expect(shows()).toBe("success");
  });

  it("goes back to the start, counted from when success can be read", async () => {
    const { start, resolve } = requests();
    const onStatusChange = vi.fn();
    render(element({ action: start, resetAfter: 1000, onStatusChange }));
    fireEvent.click(button());
    await wait(210);
    await resolve(0);
    await wait(1300);
    expect(shows()).toBe("success");
    await wait(200);
    expect(shows()).toBe("idle");
    expect(onStatusChange.mock.calls).toEqual([["pending"], ["success"], ["idle"]]);
  });

  it("keeps success with resetAfter Infinity, and says a second one again", async () => {
    render(element({ action: () => {}, resetAfter: Number.POSITIVE_INFINITY }));
    await act(async () => fireEvent.click(button()));
    await wait(300);
    expect(spoken()).toBe("Saved");
    await wait(6000);
    expect(spoken()).toBe("");
    expect(shows()).toBe("success");
    await act(async () => fireEvent.click(button()));
    await wait(300);
    expect(spoken()).toBe("Saved");
  });

  it("counts each of two quick successes anew", async () => {
    render(element({ action: () => {}, resetAfter: 1000 }));
    await act(async () => fireEvent.click(button()));
    await wait(1100);
    expect(shows()).toBe("idle");
    await act(async () => fireEvent.click(button()));
    expect(shows()).toBe("success");
    await wait(700);
    await act(async () => fireEvent.click(button()));
    await wait(700);
    expect(shows()).toBe("success");
  });

  it("keeps an error until the next press, and hands it on", async () => {
    const { start, reject, resolve } = requests();
    const onError = vi.fn();
    render(element({ action: start, onError }));
    fireEvent.click(button());
    const offline = new Error("offline");
    await reject(0, offline);
    expect(onError).toHaveBeenCalledWith(offline);
    await wait(150);
    expect(spoken("alert")).toBe("Not saved, try again");
    await wait(600_000);
    expect(button()).toHaveAccessibleName("Not saved, try again");
    // The press is answered at once, however quickly it fails again.
    fireEvent.click(button());
    expect(shows()).toBe("pending");
    await resolve(1);
    await wait(400);
    expect(shows()).toBe("success");
  });

  it("writes an error that nobody takes to the console", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const offline = new Error("offline");
    render(element({ action: () => Promise.reject(offline) }));
    await act(async () => fireEvent.click(button()));
    expect(log.mock.calls).toEqual([[offline]]);
  });

  it("is quiet when it was taken off the page", async () => {
    const log = vi.spyOn(console, "error");
    const { start, resolve } = requests();
    const onStatusChange = vi.fn();
    const { unmount } = render(
      <StrictMode>{element({ action: start, onStatusChange })}</StrictMode>,
    );
    fireEvent.click(button());
    unmount();
    await resolve(0);
    await wait(5000);
    expect(log).not.toHaveBeenCalled();
    expect(onStatusChange.mock.calls).toEqual([["pending"]]);
  });

  it("does nothing for a press that onClick has prevented", () => {
    const { start } = requests();
    render(element({ action: start, onClick: (event) => event.preventDefault() }));
    fireEvent.click(button());
    expect(start).not.toHaveBeenCalled();
  });
});

describe("with a status of the caller's", () => {
  it("shows it, says it once, and success ends by itself", async () => {
    const onStatusChange = vi.fn();
    const { rerender } = render(element({ status: "pending", onStatusChange }));
    expect(button()).toHaveAttribute("aria-disabled", "true");
    await wait(210);
    expect(shows()).toBe("pending");
    rerender(element({ status: "success", onStatusChange }));
    await wait(700);
    expect(shows()).toBe("success");
    expect(spoken()).toBe("Saved");
    rerender(element({ status: "success", onStatusChange }));
    await wait(2000);
    expect(shows()).toBe("idle");
    expect(onStatusChange.mock.calls).toEqual([["idle"]]);
    // The same again, as from a form that is sent twice.
    rerender(element({ status: "pending", onStatusChange }));
    rerender(element({ status: "success", onStatusChange }));
    expect(shows()).toBe("success");
  });

  it("says a second success again and counts it anew, though it came too quickly for a spinner", async () => {
    const { rerender } = render(element({ status: "pending" }));
    rerender(element({ status: "success" }));
    await wait(1500);
    expect(spoken()).toBe("Saved");
    rerender(element({ status: "pending" }));
    await wait(100);
    rerender(element({ status: "success" }));
    // Empty for a moment, or a screen reader takes the same words for the old ones.
    await wait(250);
    expect(spoken()).toBe("");
    await wait(750);
    expect(spoken()).toBe("Saved");
    expect(shows()).toBe("success");
    await wait(1000);
    expect(shows()).toBe("idle");
  });

  it("goes to the newest when it changes again in mid-change", async () => {
    const { rerender } = render(element({ status: "error" }));
    for (const status of ["pending", "success", "idle"] as const) rerender(element({ status }));
    await wait(1000);
    expect(shows()).toBe("idle");
    expect(spoken()).toBe("");
  });

  it("follows an action when the caller keeps its status", async () => {
    render(<Kept />);
    const kept = () => document.querySelector("output")?.textContent;
    await act(async () => fireEvent.click(button()));
    expect(kept()).toBe("success");
    expect(shows()).toBe("success");
    await wait(2100);
    expect(kept()).toBe("idle");
    expect(shows()).toBe("idle");
  });

  it("sends its form once, and nothing of its own with it", async () => {
    const onSubmit = vi.fn((event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      return [...new FormData(event.currentTarget)];
    });
    const form = (status: StatusButtonStatus) => (
      <form onSubmit={onSubmit}>
        <input name="town" defaultValue="Ystad" aria-label="Town" />
        {element({ type: "submit", status, progress: 0.4 })}
      </form>
    );
    const { rerender } = render(form("idle"));
    fireEvent.click(button());
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.results[0]?.value).toEqual([["town", "Ystad"]]);
    rerender(form("pending"));
    fireEvent.click(button());
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});

describe("what it says", () => {
  it("keeps the children's words where a label is missing, and names the sign instead", async () => {
    const plain = (status: StatusButtonStatus) => (
      <StatusButton status={status} resetAfter={Number.POSITIVE_INFINITY}>
        Subscribe
      </StatusButton>
    );
    const { rerender } = render(plain("idle"));
    expect(button()).toHaveAccessibleName("Subscribe");
    rerender(plain("success"));
    expect(button()).toHaveAccessibleName("Done Subscribe");
    await wait(300);
    expect(spoken()).toBe("Done");
    rerender(plain("error"));
    expect(button()).toHaveAccessibleName("Failed Subscribe");
  });

  it("takes messages that say more than the button", async () => {
    render(element({ action: () => {}, successMessage: "Your address was saved" }));
    await act(async () => fireEvent.click(button()));
    await wait(300);
    expect(spoken()).toBe("Your address was saved");
    expect(button()).toHaveAccessibleName("Saved");
  });

  it("describes how far it is, beside the caller's description, and only while it works", async () => {
    const { rerender } = render(
      <>
        {element({ status: "pending", progress: 0.426, "aria-describedby": "size", delay: 0 })}
        <span id="size">3 files</span>
      </>,
    );
    expect(button()).toHaveAccessibleDescription("3 files 42%");
    const bar = () =>
      button().querySelector<HTMLElement>("[data-slot=status-button-progress-fill]");
    expect(bar()?.style.scale).toBe("0.426 1");
    rerender(element({ status: "pending", progress: 7, progressLabel: (n) => `${n} von 100` }));
    expect(button()).toHaveAccessibleDescription("100 von 100");
    rerender(element({ status: "pending", progress: Number.NaN }));
    expect(bar()).toBeNull();
    rerender(element({ status: "idle", progress: 0.5 }));
    await wait(500);
    expect(bar()).toBeNull();
    expect(button()).not.toHaveAccessibleDescription();
  });

  it("has no accessibility violations in any status", async () => {
    vi.useRealTimers();
    const { container } = render(
      <div>
        {(["idle", "pending", "success", "error"] as const).map((status) => (
          <StatusButton key={status} status={status} progress={0.5}>
            {status}
          </StatusButton>
        ))}
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

it("gives its ref, its props and its render to the button, and nobody else", async () => {
  vi.useRealTimers();
  const ref = createRef<HTMLElement>();
  const { start } = requests();
  render(element({ action: start, disabled: true, id: "save", className: "mine", ...{ ref } }));
  expect(ref.current).toBe(button());
  expect(button()).toHaveAttribute("id", "save");
  expect([...button().classList].at(-1)).toBe("mine");
  await userEvent.click(button());
  expect(start).not.toHaveBeenCalled();
});

it("is drawn in its status by a server", () => {
  const html = renderToString(element({ status: "error" }));
  expect(html).toContain('data-status="error"');
  expect(html).not.toContain('aria-busy="true"');
});
