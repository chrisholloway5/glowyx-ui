// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { CheckInbox, type CheckInboxProps } from "./check-inbox";
import * as data from "./check-inbox-data";
import type { CheckInboxChange, CheckInboxStatus } from "./check-inbox-form";

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

const { labels } = data;

testSectionContract(CheckInbox, {
  level: 1,
  looks: [
    { errand: "Ines asks you into Harbour Studio", codeHref: "/code", onCheck: async () => "sent" },
    { defaultStatus: "bounced" },
    { defaultStatus: "expired", onChangeAddress: null },
  ],
  optional: { picture: null, mail: null, hint: null, lasts: null, signIn: null },
  data,
});

const again = () => screen.getByRole("button", { name: labels.resend.again });
const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: labels.email });
/** Every address that the page says. */
const addresses = () =>
  Array.from(document.querySelectorAll("[data-slot=auth-address]"), (one) => one.textContent);
const sending = () => vi.fn<CheckInboxChange>(async () => ({ ok: true }));
const pass = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000));

/** Whether the tab can be seen. */
function setVisible(visible: boolean) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(visible ? "visible" : "hidden");
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

describe("sending again", () => {
  it("waits, writes to the address that stands there, and waits longer the next time", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onResend = sending();
    render(<CheckInbox onResend={onResend} email="ada@example.org" />);
    await act(async () => again().click());
    expect(onResend).not.toHaveBeenCalled();
    await pass(31);
    await act(async () => again().click());
    expect(onResend.mock.calls[0]?.[0]).toBe("ada@example.org");
    expect(screen.getByText(labels.resend.sent)).toBeInTheDocument();
    expect(again()).toHaveAccessibleDescription(labels.resend.wait("60 seconds"));
  });

  it("goes on with the wait after a reload, and keeps no address", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const page = <CheckInbox resendId="m-1" email="ada@example.org" onResend={sending()} />;
    render(page);
    await pass(20);
    cleanup();
    render(page);
    await pass(0);
    expect(again()).toHaveAccessibleDescription(/in (9|10) seconds/);
    expect(JSON.stringify({ ...sessionStorage })).not.toContain("ada");
  });

  it("is possible at once for an email that is of no use", () => {
    render(<CheckInbox defaultStatus="expired" />);
    expect(again()).not.toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(labels.expired)).toBeInTheDocument();
  });
});

describe("a wrong address", () => {
  it("is mended in its place, and the next mail goes to the right one", async () => {
    const onChangeAddress = sending();
    const onResend = sending();
    render(<CheckInbox email="ada@exmaple.org" {...{ onChangeAddress, onResend }} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: labels.change }));
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("ada@exmaple.org");
    await user.clear(field());
    await user.type(field(), "ada@example.org{Enter}");
    await waitFor(() => expect(screen.queryByRole("form")).toBeNull());
    expect(onChangeAddress.mock.calls[0]?.[0]).toBe("ada@example.org");
    // Once above, and once in what is said.
    expect(addresses()).toEqual(["ada@example.org", "ada@example.org"]);
    expect(screen.getByRole("button", { name: labels.change })).toHaveFocus();
    // The new mail has a wait of its own.
    expect(again()).toHaveAttribute("aria-disabled", "true");
  });

  it("may stay as it is, and says why another one won't do", async () => {
    const onChangeAddress: CheckInboxChange = async () => ({ ok: false, message: "Not that one." });
    render(<CheckInbox onChangeAddress={onChangeAddress} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: labels.change }));
    await user.click(screen.getByRole("button", { name: labels.submit }));
    expect(await screen.findByText("Not that one.")).toBeInTheDocument();
    expect(field()).toHaveValue(data.email);
    await user.click(screen.getByRole("button", { name: labels.cancel }));
    expect(screen.queryByRole("form")).toBeNull();
    expect(addresses()).toEqual([data.email]);
  });

  it("can't be changed where the app says so", () => {
    render(<CheckInbox onChangeAddress={null} />);
    expect(screen.queryByRole("button", { name: labels.change })).toBeNull();
  });
});

describe("asking what became of the email", () => {
  const show = (props: CheckInboxProps) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    return render(<CheckInbox {...props} />);
  };

  it("goes on by itself once the address is confirmed elsewhere, and says so", async () => {
    window.history.replaceState(null, "", "/check-inbox?next=%2Forders");
    let status: CheckInboxStatus = "sent";
    const onCheck = vi.fn(async () => status);
    const onDone = vi.fn();
    show({ onCheck, onDone });
    expect(screen.getByText(new RegExp(labels.goesOn))).toBeInTheDocument();
    await pass(11);
    expect(onDone).not.toHaveBeenCalled();
    status = "confirmed";
    await pass(5);
    expect(onDone.mock.calls).toEqual([["/orders"]]);
    expect(screen.getByText(labels.confirmed)).toBeInTheDocument();
    const asked = onCheck.mock.calls.length;
    await pass(20);
    expect(onCheck).toHaveBeenCalledTimes(asked);
  });

  it("rests in a tab that nobody sees, and asks at once on the way back", async () => {
    const onCheck = vi.fn(async (): Promise<CheckInboxStatus> => "sent");
    show({ onCheck });
    await pass(1);
    const asked = onCheck.mock.calls.length;
    setVisible(false);
    await pass(60);
    expect(onCheck).toHaveBeenCalledTimes(asked);
    setVisible(true);
    await pass(0);
    expect(onCheck).toHaveBeenCalledTimes(asked + 1);
  });

  it("says that the email came back, and stops saying so for the next one", async () => {
    let status: CheckInboxStatus = "bounced";
    const answers: (() => void)[] = [];
    const onChangeAddress = sending();
    let slow = false;
    const onCheck = () =>
      slow
        ? new Promise<CheckInboxStatus>((done) => answers.push(() => done(status)))
        : Promise.resolve(status);
    show({ onCheck, onChangeAddress });
    await pass(1);
    expect(screen.getByText(labels.bounced)).toBeInTheDocument();
    slow = true;
    await pass(5);
    await act(async () => screen.getByRole("button", { name: labels.change }).click());
    await act(async () => screen.getByRole("button", { name: labels.submit }).click());
    await pass(0);
    expect(screen.queryByText(labels.bounced)).toBeNull();
    // An answer about the first mail that comes now is about nothing any more.
    await act(async () => answers[0]?.());
    expect(screen.queryByText(labels.bounced)).toBeNull();
    status = "sent";
  });

  it("keeps asking after no answer, and promises nothing without onCheck", async () => {
    const onCheck = vi.fn(() => Promise.reject(new Error("No network")));
    show({ onCheck });
    await pass(11);
    expect(onCheck.mock.calls.length).toBeGreaterThan(1);
    cleanup();
    render(<CheckInbox />);
    expect(screen.queryByText(new RegExp(labels.goesOn))).toBeNull();
  });
});

it("says that the sample sends nothing", async () => {
  render(<CheckInbox defaultStatus="expired" />);
  await userEvent.setup().click(again());
  expect(await screen.findByText(/This is a sample: no email was sent/)).toBeInTheDocument();
});
