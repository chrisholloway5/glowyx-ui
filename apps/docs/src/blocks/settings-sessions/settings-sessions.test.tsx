// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SettingsSessions } from "./settings-sessions";
import * as data from "./settings-sessions-data";

afterEach(cleanup);

const { labels, sessions, text } = data;
const many = Array.from({ length: 12 }, (_, at) => ({
  id: `phone-${at}`,
  device: `Phone ${at + 1}`,
  app: "Tolmere app",
  kind: "phone" as const,
  lastActiveAt: `2026-06-${String(18 - at).padStart(2, "0")}T07:00:00Z`,
}));

testSectionContract(SettingsSessions, {
  landmark: "region",
  level: 2,
  looks: [
    { sessions: sessions.slice(0, 1), now: data.now },
    { sessions: many, now: data.now },
  ],
  optional: { description: "" },
  data,
  addresses: ["devices"],
  later: [
    labels.hideDetails,
    labels.noAddress,
    labels.askAllText,
    labels.cancel,
    labels.retry,
    labels.onlyHere,
    labels.error,
    labels.offline,
    labels.wait,
    labels.sample,
    ...sessions.map(({ address }) => address ?? ""),
    // They stand in one text with the browser, and near a place.
    ...sessions.flatMap(({ device, app, place = "" }) => [device, app, place]),
    data.now,
  ],
});

const rows = () => within(screen.getByRole("list", { name: labels.list })).getAllByRole("listitem");
const out = (name: string) => screen.getByRole("button", { name: labels.signOutOf(name) });
const names = {
  phone: "Phone, Tolmere app",
  server: "Studio server, Tolmere command line",
  unknown: "Unknown device, Unknown browser",
};
const fine = async () => {};

it("puts this device first, without a button, and the others by when they were used", () => {
  render(<SettingsSessions sessions={[...sessions].reverse()} now={data.now} />);
  const [first, second, , , last] = rows();
  expect(first).toHaveTextContent(labels.current);
  expect(within(first as HTMLElement).queryByRole("button")).not.toBeInTheDocument();
  expect(second).toHaveTextContent("Last used 2 hours ago");
  expect(last).toHaveTextContent(labels.unused(90));
});

describe("signing one out", () => {
  it("takes its row away once the server agrees, and goes on to the next", async () => {
    let agree = () => {};
    const onSignOut = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          agree = resolve;
        }),
    );
    render(<SettingsSessions sessions={sessions} onSignOut={onSignOut} />);
    await userEvent.setup().click(out(names.phone));
    expect(onSignOut).toHaveBeenCalledWith("phone", expect.anything());
    expect(rows()).toHaveLength(5);
    agree();
    expect(await screen.findByText(labels.signedOut(names.phone))).toBeInTheDocument();
    expect(rows()).toHaveLength(4);
    await waitFor(() => expect(out(names.server)).toHaveFocus());
  });

  it("goes back to the one before after the last row, and to the title after the last of all", async () => {
    render(<SettingsSessions sessions={sessions.slice(0, 3)} onSignOut={fine} />);
    const user = userEvent.setup();
    await user.click(out(names.server));
    await waitFor(() => expect(out(names.phone)).toHaveFocus());
    await user.click(out(names.phone));
    await waitFor(() => expect(screen.getByRole("heading", { name: text.title })).toHaveFocus());
    expect(screen.getByText(labels.onlyHere)).toBeInTheDocument();
    expect(screen.queryByText(/^Sign out everywhere/)).not.toBeInTheDocument();
  });

  it("keeps the row and says why when it didn't work", async () => {
    render(
      <SettingsSessions
        sessions={sessions}
        onSignOut={async () => ({ ok: false, message: "The server is asleep." })}
      />,
    );
    await userEvent.setup().click(out(names.phone));
    expect(await screen.findByText("The server is asleep.")).toBeInTheDocument();
    expect(rows()[1]).toHaveTextContent("The server is asleep.");
    expect(out(names.phone)).toHaveFocus();
  });

  it("leaves the focus where somebody is by then, or Enter would sign out another one", async () => {
    let agree = () => {};
    const onSignOut = () =>
      new Promise<void>((resolve) => {
        agree = resolve;
      });
    render(<SettingsSessions sessions={sessions} onSignOut={onSignOut} />);
    await userEvent.setup().click(out(names.phone));
    act(() => out(names.unknown).focus());
    agree();
    expect(await screen.findByText(labels.signedOut(names.phone))).toBeInTheDocument();
    expect(out(names.unknown)).toHaveFocus();
  });

  it("shows one again that was used after that, as it wasn't signed out", async () => {
    const { rerender } = render(<SettingsSessions sessions={sessions} onSignOut={fine} />);
    await userEvent.setup().click(out(names.phone));
    await waitFor(() => expect(rows()).toHaveLength(4));
    rerender(<SettingsSessions sessions={[...sessions]} onSignOut={fine} />);
    expect(rows()).toHaveLength(4);
    const used = sessions.map((one) =>
      one.id === "phone" ? { ...one, lastActiveAt: "2026-06-18T10:29:00Z" } : one,
    );
    rerender(<SettingsSessions sessions={used} onSignOut={fine} />);
    expect(rows()).toHaveLength(5);
  });

  it("tells a limit without a word of its own as one", async () => {
    render(
      <SettingsSessions
        sessions={sessions}
        onSignOut={async () => ({ ok: false, retryAfter: 0 })}
        onSignOutOthers={async () => ({ ok: false, retryAfter: 30 })}
      />,
    );
    const user = userEvent.setup();
    await user.click(out(names.phone));
    await waitFor(() => expect(rows()[1]).toHaveTextContent(labels.wait));
    await user.click(screen.getByRole("button", { name: labels.signOutAll(4) }));
    const ask = await screen.findByRole("dialog", { name: labels.askAll(4) });
    await user.click(within(ask).getByRole("button", { name: labels.doAll(4) }));
    expect((await within(ask).findAllByText(labels.wait))[0]).toBeInTheDocument();
  });
});

describe("signing out everywhere else", () => {
  it("asks first, with the number, and leaves only this device", async () => {
    const onSignOutOthers = vi.fn(async () => ({ ok: true as const, data: { signedOut: 4 } }));
    render(
      <SettingsSessions sessions={sessions} onSignOut={fine} onSignOutOthers={onSignOutOthers} />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: labels.signOutAll(4) }));
    const ask = await screen.findByRole("dialog", { name: labels.askAll(4) });
    expect(onSignOutOthers).not.toHaveBeenCalled();
    await user.click(within(ask).getByRole("button", { name: labels.doAll(4) }));
    expect(await screen.findByText(labels.signedOutAll(4))).toBeInTheDocument();
    expect(rows()).toHaveLength(1);
    await waitFor(() => expect(screen.getByRole("heading", { name: text.title })).toHaveFocus());
  });
});

it("gives no number of its own when the server has counted none", async () => {
  render(<SettingsSessions sessions={sessions} onSignOut={fine} onSignOutOthers={fine} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: labels.signOutAll(4) }));
  await user.click(await screen.findByRole("button", { name: labels.doAll(4) }));
  expect(
    await screen.findByText("All other devices were signed out. Only this one is left."),
  ).toBeInTheDocument();
});

it("folds a long list, and goes on where it was cut", async () => {
  render(<SettingsSessions sessions={many} now={data.now} onSignOut={fine} />);
  expect(rows()).toHaveLength(8);
  await userEvent.setup().click(screen.getByRole("button", { name: labels.showAll(12) }));
  expect(rows()).toHaveLength(12);
  await waitFor(() => expect(out("Phone 9, Tolmere app")).toHaveFocus());
  cleanup();
  render(<SettingsSessions sessions={many.slice(0, 9)} now={data.now} />);
  expect(rows()).toHaveLength(9);
});

it("shows addresses and exact times to whoever asks for them", async () => {
  render(<SettingsSessions />);
  expect(screen.queryByText("192.0.2.24")).not.toBeInTheDocument();
  await userEvent.setup().click(screen.getByRole("button", { name: labels.showDetails }));
  expect(screen.getByText("192.0.2.24")).toBeInTheDocument();
  expect(rows()[1]).toHaveTextContent("June 18, 2026 at 8:41 AM");
});
