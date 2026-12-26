import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AuthResend } from "./auth-resend.js";

beforeEach(() => void vi.useFakeTimers({ now: new Date("2026-06-18T10:30:00Z") }));
afterEach(() => void vi.useRealTimers());

const later = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000));
const button = () => screen.getByRole("button");

describe("AuthResend", () => {
  it("keeps its name and the focus while it is too early, and says how long it takes", async () => {
    const send = vi.fn(async () => undefined);
    render(<AuthResend send={send} wait={90} />);
    await later(0);
    expect(button()).toHaveAccessibleName("Send again");
    expect(button()).toHaveAccessibleDescription("You can send it again in 90 seconds.");
    expect(screen.getByText("in 1:30")).toHaveAttribute("aria-hidden", "true");
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).not.toHaveAttribute("disabled");
    fireEvent.click(button());
    expect(send).not.toHaveBeenCalled();
    await later(89);
    expect(button()).toHaveAccessibleDescription("You can send it again in 1 second.");
    await later(1);
    expect(button()).not.toHaveAttribute("aria-disabled", "true");
    expect(button()).not.toHaveAttribute("aria-describedby");
  });

  it("sends once for two presses, says so in a place that was there before, and waits anew", async () => {
    const send = vi.fn(() => new Promise<undefined>((done) => setTimeout(done, 500)));
    render(<AuthResend send={send} startWaiting={false} waits={[30, 60]} />);
    const said = screen.getByRole("status");
    expect(said).toHaveTextContent("");
    fireEvent.click(button());
    fireEvent.click(button());
    await later(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toBe(said);
    expect(said).toHaveTextContent("Sent again. Only the newest one works.");
    expect(button()).toHaveAttribute("aria-disabled", "true");
  });

  it("says a long wait in minutes, hours and days, and never too short", async () => {
    render(
      <AuthResend
        send={async () => ({ ok: false, message: "No.", retryAfter: 3600 })}
        wait={125}
      />,
    );
    await later(0);
    expect(button()).toHaveAccessibleDescription("You can send it again in 3 minutes.");
    expect(screen.getByText("in 2:05")).toBeInTheDocument();
    await later(6);
    expect(button()).toHaveAccessibleDescription("You can send it again in 119 seconds.");
    await later(119);
    fireEvent.click(button());
    await later(0);
    expect(button()).toHaveAccessibleDescription("You can send it again in 1 hour.");
    expect(screen.getByText("in 1:00:00")).toBeInTheDocument();
    await later(1);
    expect(button()).toHaveAccessibleDescription("You can send it again in 1 hour.");
    cleanup();
    render(<AuthResend send={async () => undefined} wait={90_000} />);
    await later(0);
    expect(button()).toHaveAccessibleDescription("You can send it again in 1 day 1 hour.");
  });

  it("writes the length of the wait in the language of its words", async () => {
    const labels = {
      left: (time: string) => `in ${time}`,
      wait: (time: string) => `Wieder möglich in ${time}.`,
    };
    render(<AuthResend send={async () => undefined} wait={7200} locale="de" labels={labels} />);
    await later(0);
    expect(button()).toHaveAccessibleDescription("Wieder möglich in 2 Stunden.");
  });

  it("says why it wasn't sent, and speaks another language", async () => {
    const { container } = render(
      <AuthResend
        send={async () => ({ ok: false, message: "Zu oft.", retryAfter: 60 })}
        startWaiting={false}
        labels={{
          again: "Noch einmal",
          left: (_, s) => `in ${s} s`,
          wait: (_, s) => `Noch ${s} s.`,
        }}
      />,
    );
    fireEvent.click(button());
    await later(0);
    expect(screen.getByRole("alert")).toHaveTextContent("Zu oft.");
    expect(screen.getByRole("status")).toHaveTextContent("");
    expect(button()).toHaveAccessibleName("Noch einmal");
    expect(button()).toHaveAccessibleDescription("Noch 60 s.");
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });
});
