// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SettingsSecurity } from "./settings-security";
import { adviceFor } from "./settings-security-advice";
import * as data from "./settings-security-data";

afterEach(cleanup);

const { events, labels, protection } = data;
const odd = {
  id: "odd",
  text: "Signed in on Unknown device",
  place: "Lisbon, Portugal",
  at: "2026-06-18T03:12:00Z",
  isOdd: true,
};
const bare = {
  password: null,
  passkeys: 0,
  secondStep: null,
  recoveryCodes: null,
  devices: 1,
  providers: [],
};

testSectionContract(SettingsSecurity, {
  landmark: "none",
  level: 2,
  looks: [
    { protection: { ...protection, recoveryCodes: 7 } },
    { protection: bare, events: [], historyHref: null },
    { events: [odd, ...events] },
    { managed: { by: "Harbour Studio", rows: ["password", "secondStep"] } },
  ],
  optional: { historyHref: null },
  data,
  addresses: ["second-step"],
  later: [
    ...[
      labels.well,
      labels.wellText,
      labels.held,
      labels.adviceText.secondStep,
      labels.adviceAction.secondStep,
    ],
    ...Object.values(labels.addAction),
    ...[labels.passwordThere, labels.noPassword, labels.noPasskeys, labels.noSecondStep],
    ...[labels.noCodes, labels.noProviders, labels.noEvents],
    ...[labels.odd, labels.oddYes, labels.oddNo, labels.oddThanks, labels.secure],
    ...[labels.secureText, labels.signOutOthers, labels.newPassword, labels.newPasswordText],
    ...[labels.checkProviders, labels.checkProvidersText, labels.secured],
    ...[labels.error, labels.offline, labels.wait, labels.sample],
    ...events.map(({ place = "" }) => place),
  ],
});

const fine = async () => {};
const button = (name: string) => screen.getByRole("button", { name });

describe("the advice", () => {
  it.each([
    ["a second step before anything else", bare, "secondStep"],
    ["codes, once they run out", { ...protection, recoveryCodes: 2 }, "recoveryCodes"],
    [
      "codes, for a second step without any",
      { ...protection, recoveryCodes: null },
      "recoveryCodes",
    ],
    ["nothing for somebody with a passkey", { ...bare, passkeys: 1 }, null],
    ["nothing when all is there", { ...protection, recoveryCodes: 7 }, null],
  ])("is %s", (_, given, expected) => {
    expect(adviceFor(given)).toBe(expected);
  });

  it("stands there once, or says that nothing is left", () => {
    const { rerender } = render(<SettingsSecurity protection={bare} />);
    expect(screen.getByRole("heading", { name: labels.advice })).toBeInTheDocument();
    rerender(<SettingsSecurity protection={{ ...protection, recoveryCodes: 7 }} />);
    expect(screen.queryByRole("heading", { name: labels.advice })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: labels.well })).toBeInTheDocument();
  });

  it("warns of no password for its age", () => {
    const old = {
      ...protection,
      recoveryCodes: 7,
      password: { changedAt: "2009-01-01T00:00:00Z" },
    };
    render(<SettingsSecurity protection={old} />);
    expect(screen.getByRole("heading", { name: labels.well })).toBeInTheDocument();
    expect(screen.getByText(/Jan 1, 2009/)).toBeInTheDocument();
  });

  it("gives way to an odd event, and to what the company decides", () => {
    const { rerender } = render(<SettingsSecurity events={[odd]} />);
    expect(screen.queryByRole("heading", { name: labels.advice })).not.toBeInTheDocument();
    rerender(<SettingsSecurity managed={{ by: "Harbour Studio", rows: ["recoveryCodes"] }} />);
    expect(screen.queryByRole("heading", { name: labels.advice })).not.toBeInTheDocument();
    // Codes are still running out, so it doesn't praise the account either.
    expect(screen.queryByRole("heading", { name: labels.well })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: labels.held })).toBeInTheDocument();
    expect(screen.getByText(labels.managed("Harbour Studio"))).toBeInTheDocument();
  });
});

it("names in every button what it is about, and adds what isn't there", () => {
  const names = () =>
    within(screen.getByRole("region", { name: labels.rows }))
      .getAllByRole("link")
      .map(({ textContent }) => textContent);
  const { rerender } = render(<SettingsSecurity />);
  expect(names()).toEqual(Object.values(labels.action));
  rerender(<SettingsSecurity protection={bare} />);
  const { password, passkeys, secondStep, providers } = labels.addAction;
  expect(names()).toEqual([password, passkeys, secondStep, labels.action.devices, providers]);
});

it("has no row and no step for ways in that aren't offered", async () => {
  const offered = { ...bare, passkeys: null, providers: null };
  render(<SettingsSecurity protection={offered} events={[odd]} onSignOutOthers={fine} />);
  const rows = within(screen.getByRole("region", { name: labels.rows })).getAllByRole("link");
  const { password, secondStep } = labels.addAction;
  expect(rows.map(({ textContent }) => textContent)).toEqual([
    password,
    secondStep,
    labels.action.devices,
  ]);
  await userEvent.setup().click(button(labels.oddNo));
  expect(screen.getByText(labels.newPassword)).toBeInTheDocument();
  expect(screen.queryByText(labels.checkProviders)).not.toBeInTheDocument();
});

describe("an odd event", () => {
  it("goes when it was their own, and isn't asked about again", async () => {
    const onThatWasMe = vi.fn(fine);
    render(
      <SettingsSecurity
        events={[odd, ...events]}
        onThatWasMe={onThatWasMe}
        onSignOutOthers={fine}
      />,
    );
    await userEvent.setup().click(button(labels.oddYes));
    expect(onThatWasMe).toHaveBeenCalledWith("odd", expect.anything());
    expect(await screen.findByText(labels.oddThanks)).toBeInTheDocument();
    expect(screen.queryByText(labels.odd)).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("heading", { name: labels.advice })).toHaveFocus());
  });

  it("begins with signing everybody else out when it wasn't, and hands on from step to step", async () => {
    const onSignOutOthers = vi.fn(async () => ({ ok: true as const, data: { signedOut: 4 } }));
    render(
      <SettingsSecurity events={[odd]} onThatWasMe={fine} onSignOutOthers={onSignOutOthers} />,
    );
    const user = userEvent.setup();
    await user.click(button(labels.oddNo));
    await waitFor(() => expect(button(labels.signOutOthers)).toHaveFocus());
    expect(button(labels.secured)).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter}");
    expect(await screen.findByText(labels.signedOut(4))).toBeInTheDocument();
    expect(onSignOutOthers).toHaveBeenCalledTimes(1);
    const next = screen.getByRole("link", { name: labels.newPassword });
    await waitFor(() => expect(next).toHaveFocus());
    expect(next).toHaveAttribute("href", "#password");
    await user.click(button(labels.secured));
    expect(screen.queryByText(labels.secure)).not.toBeInTheDocument();
  });

  it("stays when no answer came, and says so", async () => {
    render(
      <SettingsSecurity
        events={[odd]}
        onThatWasMe={async () => ({ ok: false })}
        onSignOutOthers={async () => ({ ok: false })}
      />,
    );
    const user = userEvent.setup();
    await user.click(button(labels.oddYes));
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    await user.click(button(labels.oddNo));
    await user.click(button(labels.signOutOthers));
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    expect(button(labels.signOutOthers)).toBeInTheDocument();
  });

  it("asks about one after the other, and about none of them twice", async () => {
    const second = { ...odd, id: "second", text: "Signed in on Another device" };
    const onThatWasMe = vi.fn(fine);
    render(<SettingsSecurity events={[odd, second]} onThatWasMe={onThatWasMe} />);
    const user = userEvent.setup();
    await user.click(button(labels.oddYes));
    await waitFor(() => expect(screen.getByRole("heading", { name: labels.odd })).toHaveFocus());
    // It was there from the start, so nobody has to be alarmed by it.
    const [question] = screen.getAllByText("Signed in on Another device");
    expect(question?.closest("[role=alert]")).toBeNull();
    await user.click(button(labels.oddYes));
    await waitFor(() => expect(screen.queryByText(labels.odd)).not.toBeInTheDocument());
    expect(onThatWasMe.mock.calls.map(([id]: unknown[]) => id)).toEqual(["odd", "second"]);
  });

  it("goes on with the steps when somebody has pressed Yes by a slip, whatever comes of that", async () => {
    let settle = () => {};
    const onThatWasMe = () =>
      new Promise<void>((resolve) => {
        settle = resolve;
      });
    render(<SettingsSecurity events={[odd]} onThatWasMe={onThatWasMe} onSignOutOthers={fine} />);
    const user = userEvent.setup();
    await user.click(button(labels.oddYes));
    await user.click(button(labels.oddNo));
    settle();
    await act(async () => {});
    expect(button(labels.signOutOthers)).toBeInTheDocument();
    expect(screen.queryByText(labels.oddThanks)).not.toBeInTheDocument();
  });

  it("keeps the steps until they are done, though the page finds the event no longer odd", async () => {
    const onSignOutOthers = vi.fn(fine);
    const { rerender } = render(
      <SettingsSecurity events={[odd]} onSignOutOthers={onSignOutOthers} />,
    );
    const user = userEvent.setup();
    await user.click(button(labels.oddNo));
    await user.click(button(labels.signOutOthers));
    // The server didn't count them, so nobody claims a number.
    expect(await screen.findByText("All other devices were signed out.")).toBeInTheDocument();
    expect(onSignOutOthers).toHaveBeenCalledWith(expect.objectContaining({ oddEvent: "odd" }));
    expect(screen.getByText(labels.deviceCount(1))).toBeInTheDocument();
    rerender(
      <SettingsSecurity
        events={[{ ...odd, isOdd: false }]}
        protection={{ ...protection, devices: 1 }}
        onSignOutOthers={onSignOutOthers}
      />,
    );
    expect(screen.getByRole("link", { name: labels.newPassword })).toBeInTheDocument();
    await user.click(button(labels.secured));
    await waitFor(() => expect(screen.getByRole("heading", { name: labels.advice })).toHaveFocus());
  });

  it("tells a limit without a word of its own as one", async () => {
    const no = async () => ({ ok: false as const, retryAfter: 0 });
    render(<SettingsSecurity events={[odd]} onThatWasMe={no} onSignOutOthers={no} />);
    const user = userEvent.setup();
    await user.click(button(labels.oddYes));
    expect(await screen.findByText(labels.wait)).toBeInTheDocument();
    await user.click(button(labels.oddNo));
    await user.click(button(labels.signOutOthers));
    expect(await screen.findByText(labels.wait)).toBeInTheDocument();
  });

  it("is an alert only when it comes while the page is open", () => {
    const { rerender } = render(<SettingsSecurity events={[odd]} />);
    // Each empty place for an error is an alert too, so it looks for the one with the event.
    const alarm = () => {
      const [first] = screen.getAllByText("Signed in on Unknown device");
      return first?.closest("[role=alert]") ?? null;
    };
    expect(alarm()).toBeNull();
    rerender(<SettingsSecurity events={[{ ...odd, id: "newer" }]} />);
    expect(alarm()).toBeInTheDocument();
  });
});
