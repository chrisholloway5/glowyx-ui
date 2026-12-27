// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ConfirmIdentityProps, type FormResult, StepUpProvider, useStepUp } from "glowyx-ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type AccountActions, SettingsAccount } from "./settings-account";
import * as data from "./settings-account-data";

afterEach(cleanup);

const { account, labels } = data;

testSectionContract(SettingsAccount, {
  landmark: "none",
  level: 2,
  looks: [
    { account: { ...account, waiting: "ada@harbour-studio.example", others: [], phone: null } },
    { locked: { reason: "Harbour Studio sets your address" }, isPhoneNeeded: true },
    { closeBlocked: null },
  ],
  optional: { closeBlocked: null },
  data,
  addresses: ["email", "phone", "close"],
  later: [
    ...[labels.changeEmail, labels.newEmail, labels.sendLink, labels.cancel, labels.worksUntil],
    ...[labels.waiting, labels.waitingText, labels.sendAgain, labels.cancelChange],
    ...[labels.noOthers, labels.addEmailHint, labels.makeMain, labels.sendLinkAgain],
    ...[labels.noEmail, labels.invalidEmail, labels.sameEmail, labels.knownEmail],
    ...[labels.isMainAlready, labels.isThereAlready, labels.wait, labels.stopped],
    ...[labels.noPhone, labels.addPhone, labels.newPhone, labels.savePhone, labels.noNumber],
    ...[labels.removePhoneAsk, labels.removePhoneText, labels.phoneRemoved, labels.phoneNeeded],
    ...[labels.findCountry, labels.suggested, labels.noCountry, labels.onlyDigits],
    ...Object.values(labels.phoneProblem),
    ...[
      labels.closeAction,
      labels.error,
      labels.offline,
      labels.retry,
      labels.sample,
      data.country,
    ],
  ],
});

const actions = (own: Partial<AccountActions> = {}): AccountActions => ({
  changeEmail: vi.fn(async () => {}),
  cancelChange: vi.fn(async () => {}),
  addEmail: vi.fn(async () => {}),
  removeEmail: vi.fn(async () => {}),
  makeMain: vi.fn(async () => {}),
  sendAgain: vi.fn(async () => {}),
  savePhone: vi.fn(async () => {}),
  ...own,
});
const signal = expect.objectContaining({ signal: expect.any(AbortSignal) });
const panel = (name: string) => within(screen.getByRole("region", { name }));
const button = (name: string) => screen.getByRole("button", { name });

/** Opens the field of the main address, and sends another one. */
async function change(address: string) {
  const user = userEvent.setup();
  await user.click(button(labels.changeEmail));
  expect(screen.getByLabelText(labels.newEmail)).toHaveFocus();
  await user.keyboard(`${address}{Enter}`);
  return user;
}

it("asks for no telephone number where the app does nothing with it", () => {
  const { phone: _, ...rest } = account;
  render(<SettingsAccount account={rest} />);
  expect(screen.queryByRole("region", { name: labels.phone })).toBeNull();
  expect(screen.getByRole("region", { name: labels.email })).toBeInTheDocument();
  cleanup();
  render(<SettingsAccount account={{ ...rest, phone: null }} />);
  expect(screen.getByRole("region", { name: labels.phone })).toHaveTextContent(labels.noPhone);
});

/** Asks who is there. */
const Ask = ({ open, action, verify }: ConfirmIdentityProps) =>
  open && (
    <button type="button" onClick={() => verify("password", "secret")}>
      Confirm to {action}
    </button>
  );

function Protected({ send }: { send: () => Promise<FormResult<never>> }) {
  const protect = useStepUp();
  const changeEmail = () => protect(send, { action: "change your address" });
  return <SettingsAccount actions={actions({ changeEmail })} />;
}

describe("changing the main address", () => {
  it("keeps the old one until the new one is confirmed, and shows both", async () => {
    const own = actions();
    const { rerender } = render(<SettingsAccount actions={own} />);
    await change("ada@tolmere.example");
    const waiting = await screen.findByRole("group", {
      name: labels.waitingFor("ada@tolmere.example"),
    });
    await waitFor(() => expect(waiting).toHaveFocus());
    expect(own.changeEmail).toHaveBeenCalledWith("ada@tolmere.example", signal);
    expect(panel(labels.email).getByText(labels.worksUntil)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: labels.changeEmail })).not.toBeInTheDocument();
    // The link was opened, and the page hears of it.
    rerender(
      <SettingsAccount actions={own} account={{ ...account, email: "ada@tolmere.example" }} />,
    );
    expect(screen.queryByText(labels.waiting)).not.toBeInTheDocument();
    expect(button(labels.changeEmail)).toBeInTheDocument();
  });

  it("goes back to how it was when the change is canceled", async () => {
    render(<SettingsAccount actions={actions()} />);
    const user = await change("ada@tolmere.example");
    await user.click(await screen.findByRole("button", { name: labels.cancelChange }));
    expect(await screen.findByText(labels.changeCanceled(account.email))).toBeInTheDocument();
    expect(screen.queryByText(labels.waiting)).not.toBeInTheDocument();
    await waitFor(() => expect(button(labels.changeEmail)).toHaveFocus());
  });

  it("keeps what was typed when the server says no, and the button when somebody presses Escape", async () => {
    render(
      <SettingsAccount
        actions={actions({
          changeEmail: async () => ({ ok: false, errors: { email: "Somebody has it already." } }),
        })}
      />,
    );
    const user = await change("ada@tolmere.example");
    expect(await screen.findByText("Somebody has it already.")).toBeInTheDocument();
    expect(screen.getByLabelText(labels.newEmail)).toHaveValue("ada@tolmere.example");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(button(labels.changeEmail)).toHaveFocus());
  });

  it("sends nothing for the address that is there, however its letters are written", async () => {
    const own = actions();
    render(<SettingsAccount actions={own} />);
    await change("Ada.Berg@Example.com");
    expect(await screen.findByText(labels.sameEmail)).toBeInTheDocument();
    expect(own.changeEmail).not.toHaveBeenCalled();
  });

  it("asks who is there first when the server wants to know, and then goes on", async () => {
    let isSure = false;
    const send = vi.fn(async () =>
      isSure ? { ok: true as const } : { ok: false as const, stepUp: true },
    );
    render(
      <StepUpProvider
        methods={["password"]}
        dialog={Ask}
        verify={async () => {
          isSure = true;
          return { ok: true };
        }}
      >
        <Protected send={send} />
      </StepUpProvider>,
    );
    const user = await change("ada@tolmere.example");
    const ask = await screen.findByRole("button", { name: "Confirm to change your address" });
    expect(screen.queryByText(labels.waiting)).not.toBeInTheDocument();
    await user.click(ask);
    expect(await screen.findByText(labels.waiting)).toBeInTheDocument();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("is closed where the company sets it", () => {
    render(<SettingsAccount locked={{ reason: "Harbour Studio sets it" }} />);
    expect(panel(labels.email).getByText("Harbour Studio sets it")).toBeInTheDocument();
    expect(panel(labels.email).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("the other addresses", () => {
  const [first, second] = account.others;
  const open = async (address = "") => {
    const user = userEvent.setup();
    await user.click(button(labels.more(address)));
    return user;
  };

  it("has no way to remove the main one, before another has taken its place", async () => {
    const own = actions();
    render(<SettingsAccount actions={own} />);
    expect(screen.queryByRole("button", { name: labels.more(account.email) })).toBeNull();
    const user = await open(first?.address);
    await user.click(await screen.findByRole("menuitem", { name: labels.makeMain }));
    expect(own.makeMain).toHaveBeenCalledWith(first?.address, signal);
    expect(await screen.findByText(labels.isMain(first?.address ?? ""))).toBeInTheDocument();
    expect(panel(labels.email).getByText(/harbour-studio/)).toBeInTheDocument();
    expect(button(labels.more(account.email))).toBeInTheDocument();
  });

  it("offers one that isn't confirmed another link, and not to become the main one", async () => {
    const own = actions();
    render(<SettingsAccount actions={own} />);
    const user = await open(second?.address);
    expect(screen.queryByRole("menuitem", { name: labels.makeMain })).not.toBeInTheDocument();
    await user.click(await screen.findByRole("menuitem", { name: labels.sendLinkAgain }));
    expect(own.sendAgain).toHaveBeenCalledWith(second?.address, signal);
    expect(await screen.findByText(labels.sentAgain(second?.address ?? ""))).toBeInTheDocument();
  });

  it("keeps one that couldn't be removed, and says why", async () => {
    render(
      <SettingsAccount
        actions={actions({ removeEmail: async () => ({ ok: false, message: "Not today." }) })}
      />,
    );
    const user = await open(first?.address);
    await user.click(await screen.findByRole("menuitem", { name: labels.remove }));
    expect(await screen.findByText("Not today.")).toBeInTheDocument();
    expect(button(labels.more(first?.address ?? ""))).toBeInTheDocument();
  });
});

describe("the phone number", () => {
  it("can be taken away after a question, and added again", async () => {
    const own = actions();
    render(<SettingsAccount actions={own} />);
    const user = userEvent.setup();
    await user.click(button(labels.removePhone));
    const ask = await screen.findByRole("dialog", { name: labels.removePhoneAsk });
    await user.click(within(ask).getByRole("button", { name: labels.remove }));
    expect(await screen.findByText(labels.phoneRemoved)).toBeInTheDocument();
    expect(own.savePhone).toHaveBeenCalledWith(null, signal);
    await user.click(button(labels.addPhone));
    await user.type(screen.getByRole("textbox", { name: labels.newPhone }), "0113 496 0456{Enter}");
    await waitFor(() => expect(own.savePhone).toHaveBeenLastCalledWith("+441134960456", signal));
  });

  it("can't be taken away while the second step needs it", () => {
    render(<SettingsAccount isPhoneNeeded />);
    expect(screen.getByText(labels.phoneNeeded)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: labels.removePhone })).not.toBeInTheDocument();
  });
});

describe("closing the account", () => {
  it("has no button while somebody else would lose their way in, but the ways to change that", () => {
    const { rerender } = render(<SettingsAccount />);
    const close = panel(labels.close);
    expect(close.queryByRole("link", { name: labels.closeAction })).not.toBeInTheDocument();
    expect(close.getByRole("link", { name: "Choose an owner" })).toHaveAttribute(
      "href",
      "/settings/members",
    );
    rerender(<SettingsAccount closeBlocked={null} />);
    expect(panel(labels.close).getByRole("link", { name: labels.closeAction })).toHaveAttribute(
      "href",
      data.closeHref,
    );
  });
});

describe("an answer that takes its time", () => {
  /** An answer that comes when the test says so. */
  function later() {
    let settle = () => {};
    const answer = new Promise<void>((resolve) => {
      settle = resolve;
    });
    return { answer: () => answer, settle: () => settle() };
  }

  it("leaves the focus with somebody who has gone on to another field meanwhile", async () => {
    const { answer, settle } = later();
    render(<SettingsAccount actions={actions({ makeMain: answer })} />);
    const user = userEvent.setup();
    const [first] = account.others;
    await user.click(button(labels.more(first?.address ?? "")));
    await user.click(await screen.findByRole("menuitem", { name: labels.makeMain }));
    await user.click(button(labels.changePhone));
    const field = screen.getByRole("textbox", { name: labels.newPhone });
    await waitFor(() => expect(field).toHaveFocus());
    settle();
    expect(await screen.findByText(labels.isMain(first?.address ?? ""))).toBeInTheDocument();
    expect(field).toHaveFocus();
  });

  it("says that it may have gone through when somebody closes the field before it came", async () => {
    const { answer } = later();
    render(<SettingsAccount actions={actions({ changeEmail: answer })} />);
    const user = await change("ada@tolmere.example");
    expect(screen.queryByText(labels.stopped)).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(await screen.findByText(labels.stopped)).toBeInTheDocument();
    // Closed before anything was sent, there is nothing to say.
    await user.click(button(labels.changeEmail));
    await user.keyboard("{Escape}");
    expect(screen.queryByText(labels.stopped)).not.toBeInTheDocument();
  });
});

describe("a refusal", () => {
  it.each([
    ["a limit without a number", { ok: false as const, retryAfter: 0 }, labels.wait],
    ["a limit with one", { ok: false as const, retryAfter: 60 }, labels.wait],
    [
      "what is wrong with a field",
      { ok: false as const, errors: { email: "Not this.", phone: "Not this." } },
      "Not this.",
    ],
  ])("is told in every place, also %s", async (_, answer, said) => {
    const no = async () => answer;
    const own = actions({ changeEmail: no, removeEmail: no, sendAgain: no, savePhone: no });
    const { unmount } = render(
      <SettingsAccount actions={own} account={{ ...account, waiting: "b@tolmere.example" }} />,
    );
    const user = userEvent.setup();
    await user.click(button(labels.more(account.others[0]?.address ?? "")));
    await user.click(await screen.findByRole("menuitem", { name: labels.remove }));
    expect(await panel(labels.others).findByText(said)).toBeInTheDocument();
    await user.click(button(labels.sendAgain));
    expect(await panel(labels.email).findByText(said)).toBeInTheDocument();
    await user.click(button(labels.removePhone));
    const ask = await screen.findByRole("dialog", { name: labels.removePhoneAsk });
    await user.click(within(ask).getByRole("button", { name: labels.remove }));
    expect((await within(ask).findAllByText(said))[0]).toBeInTheDocument();
    unmount();
    render(<SettingsAccount actions={own} />);
    await change("ada@tolmere.example");
    expect((await panel(labels.email).findAllByText(said))[0]).toBeInTheDocument();
  });
});

it("keeps what has worked when the page draws itself again with the same account in a new object", async () => {
  const own = actions();
  const { rerender } = render(<SettingsAccount actions={own} account={{ ...account }} />);
  await change("ada@tolmere.example");
  expect(await screen.findByText(labels.waiting)).toBeInTheDocument();
  rerender(<SettingsAccount actions={own} account={{ ...account }} />);
  expect(screen.getByText(labels.waiting)).toBeInTheDocument();
});

it("says which address is there already when somebody adds one", async () => {
  render(<SettingsAccount actions={actions()} />);
  const user = userEvent.setup();
  await user.click(button(labels.addEmail));
  await user.keyboard(`${account.email}{Enter}`);
  expect(await screen.findByText("You sign in with this one already.")).toBeInTheDocument();
  await user.clear(screen.getByLabelText(labels.newEmail));
  await user.keyboard(`${account.others[0]?.address}{Enter}`);
  expect(await screen.findByText("This one is in the list already.")).toBeInTheDocument();
});

it("doesn't call the main address confirmed when it isn't, and sends its link again", async () => {
  const own = actions();
  render(
    <SettingsAccount actions={own} account={{ ...account, isConfirmed: false, others: [] }} />,
  );
  expect(screen.queryByText(labels.confirmed)).not.toBeInTheDocument();
  expect(panel(labels.email).getByText(labels.notConfirmed)).toBeInTheDocument();
  await userEvent.setup().click(button(labels.sendAgain));
  expect(own.sendAgain).toHaveBeenCalledWith(account.email, signal);
  expect(await screen.findByText(labels.sentAgain(account.email))).toBeInTheDocument();
});

it("says that it is a sample as long as it has no server", async () => {
  render(<SettingsAccount />);
  await change("ada@tolmere.example");
  expect(await screen.findByText(labels.sample, {}, { timeout: 3000 })).toBeInTheDocument();
});
