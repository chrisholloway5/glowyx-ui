// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SettingsPassword, type SettingsPasswordProps } from "./settings-password";
import * as data from "./settings-password-data";

afterEach(cleanup);

const { labels } = data;

testSectionContract(SettingsPassword, {
  landmark: "region",
  level: 2,
  looks: [
    { hasPassword: false, provider: "Northpass", devices: 0 },
    { locked: { reason: "You sign in through Harbour Studio" } },
  ],
  optional: { description: null, changedAt: null },
  data,
  addresses: ["password"],
  later: [
    // The strength is judged, and has a name, once something is typed.
    data.strength.name,
    ...Object.values(data.strength.advice),
    ...data.strength.levels,
    ...[labels.firstTitle, labels.submitFirst, labels.doneFirst, labels.again, labels.sample],
    ...[labels.noCurrent, labels.noPassword, labels.weakPassword, labels.samePassword],
    ...[labels.hidePassword, labels.passwordShown, labels.passwordHidden, labels.capsLock],
    ...[labels.error, labels.offline, data.account],
  ],
});

const good = "otter gravel violin";
const current = () => screen.getByLabelText<HTMLInputElement>(labels.current);
const password = () => screen.getByLabelText<HTMLInputElement>(labels.password);
type Save = NonNullable<SettingsPasswordProps["onSave"]>;

async function change(from: string | null, to = good) {
  const user = userEvent.setup();
  if (from !== null) await user.type(current(), from);
  await user.type(password(), to);
  await user.click(
    screen.getByRole("button", { name: from === null ? labels.submitFirst : labels.submit }),
  );
  return user;
}

it("hands over both as they were typed, and then leaves one line in place of the form", async () => {
  const onSave = vi.fn<Save>(async () => ({ ok: true, data: { signedOut: 3 } }));
  render(<SettingsPassword onSave={onSave} />);
  await change(" the old one ");
  const said = await screen.findByText(labels.done(3));
  expect(onSave).toHaveBeenCalledWith(
    { current: " the old one ", password: good, signOutOthers: true },
    expect.anything(),
  );
  await waitFor(() => expect(said.closest("p")).toHaveFocus());
  expect(screen.queryByLabelText(labels.password)).not.toBeInTheDocument();
  // And it is empty when somebody wants to change it once more.
  await userEvent.setup().click(screen.getByRole("button", { name: labels.again }));
  await waitFor(() => expect(current()).toHaveFocus());
  expect([current().value, password().value]).toEqual(["", ""]);
});

it("marks a wrong present one alone, and keeps the new one", async () => {
  render(
    <SettingsPassword
      onSave={async () => ({ ok: false, errors: { current: "That isn’t it." } })}
    />,
  );
  await change("guess");
  expect(await screen.findByText("That isn’t it.")).toBeInTheDocument();
  await waitFor(() => expect(current()).toHaveFocus());
  expect(current()).toHaveAttribute("aria-invalid", "true");
  expect(password()).toHaveValue(good);
  expect(password()).not.toHaveAttribute("aria-invalid", "true");
});

describe("what isn't sent", () => {
  it.each([
    ["nothing at all", "", "", [labels.noCurrent, labels.noPassword]],
    ["the same one again", good, good, [labels.samePassword]],
    ["a short one", "old", "otter", [labels.shortPassword(15)]],
    ["one that is soon guessed", "old", "passwordpassword", [labels.weakPassword]],
  ])("is %s", async (_, from, to, says) => {
    const onSave = vi.fn<Save>(async () => {});
    render(<SettingsPassword onSave={onSave} />);
    const user = userEvent.setup();
    if (from) await user.type(current(), from);
    if (to) await user.type(password(), to);
    await user.click(screen.getByRole("button", { name: labels.submit }));
    for (const text of says) expect(await screen.findByText(text)).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });
});

it("has a link sent to people who forgot it, and signs nobody out", async () => {
  const onForgot = vi.fn(async () => {});
  const onSave = vi.fn<Save>(async () => {});
  render(<SettingsPassword onSave={onSave} onForgot={onForgot} />);
  await userEvent.setup().click(screen.getByRole("button", { name: labels.forgot }));
  expect(await screen.findByText(labels.forgotSent(data.account))).toBeInTheDocument();
  expect(onForgot).toHaveBeenCalledTimes(1);
  expect(onSave).not.toHaveBeenCalled();
  expect(password()).toBeInTheDocument();
});

it("asks for no present password where there is none", async () => {
  const onSave = vi.fn<Save>(async () => {});
  render(<SettingsPassword hasPassword={false} provider="Northpass" onSave={onSave} />);
  expect(screen.getByText(labels.firstText("Northpass"))).toBeInTheDocument();
  expect(screen.queryByLabelText(labels.current)).not.toBeInTheDocument();
  await change(null);
  expect(await screen.findByText(labels.doneFirst)).toBeInTheDocument();
  expect(onSave.mock.calls[0]?.[0].current).toBeNull();
});

it("says when it goes on after too many tries, and sends nothing until then", async () => {
  const onSave = vi.fn<Save>(async () => ({ ok: false, retryAfter: 240 }));
  render(<SettingsPassword onSave={onSave} />);
  const user = await change("guess");
  expect(await screen.findByText(/^That was one try too many/)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: labels.submit }));
  await user.type(current(), "{Enter}");
  expect(onSave).toHaveBeenCalledTimes(1);
});

it("tells password managers which field is which, and whose it is", () => {
  const { container } = render(<SettingsPassword />);
  expect(current()).toHaveAttribute("autocomplete", "current-password");
  expect(password()).toHaveAttribute("autocomplete", "new-password");
  expect(container.querySelector("input[autocomplete=username]")).toHaveValue(data.account);
  expect(container.querySelector("form")).toHaveAttribute("method", "post");
});
