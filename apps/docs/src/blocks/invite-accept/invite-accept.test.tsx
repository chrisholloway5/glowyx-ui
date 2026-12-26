// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { InviteAccept } from "./invite-accept";
import * as data from "./invite-accept-data";
import type { InviteAnswer, InviteAsk, InviteSignUp } from "./invite-accept-form";

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

const { invite, labels, strength } = data;
const other = { state: "other", signedInAs: "ada@harbour.example" } as const;

testSectionContract(InviteAccept, {
  level: 1,
  looks: [
    {
      state: "new",
      invite: { ...invite, faces: [], inviter: { name: "Ines Farrow", confirmed: false } },
    },
    other,
    { ...other, allowOther: true },
    { state: "known" },
    { state: "member" },
    { state: "expired" },
    { state: "withdrawn" },
    { state: "full" },
    { state: "company" },
  ],
  optional: { role: null, laterHref: null },
  data,
  // The faces are a picture, whose text is how many there are.
  later: [
    ...strength.levels,
    ...Object.values(strength.advice),
    strength.name,
    ...(invite.faces ?? []).map(({ name }) => name),
  ],
});

const button = (name: string) => screen.getByRole("button", { name });
const link = (name: string) => screen.getByRole("link", { name });
const heading = () => screen.getByRole("heading", { level: 1 });
const password = () => screen.getByLabelText<HTMLInputElement>(labels.password);
const joining = (answer: InviteAnswer = { ok: true }) => vi.fn(async (_values: unknown) => answer);
const asking = () => vi.fn<InviteAsk>(async () => ({ ok: true }));
const good = "seven quiet tugboats";

describe("somebody who is signed in", () => {
  it("joins by one press, and never by opening the page", async () => {
    const onJoin = joining({ ok: true, data: { href: "/harbour" } });
    const onDone = vi.fn();
    render(<InviteAccept onJoin={onJoin} onDone={onDone} />);
    expect(heading()).toHaveTextContent("Ines Farrow invites you to Harbour Studio");
    expect(screen.getByText("The invitation runs out on Tuesday, June 23.")).toBeInTheDocument();
    expect(onJoin).not.toHaveBeenCalled();
    await userEvent.setup().dblClick(button(labels.join));
    expect(onJoin.mock.calls.map(([values]) => values)).toEqual([{ as: "invited" }]);
    await waitFor(() => expect(onDone.mock.calls).toEqual([["/harbour"]]));
  });

  it("with another address reads both, and comes back here from the change", async () => {
    window.history.replaceState(null, "", "/invitation/k3v9?from=mail");
    const onAsk = asking();
    const onJoin = joining();
    render(<InviteAccept {...other} onAsk={onAsk} onJoin={onJoin} />);
    expect(screen.getByText(/The invitation went to/)).toHaveTextContent(
      "The invitation went to ada@example.com, and you are signed in as ada@harbour.example.",
    );
    expect(link(labels.switch)).toHaveAttribute(
      "href",
      "/switch-account?next=%2Finvitation%2Fk3v9%3Ffrom%3Dmail",
    );
    expect(screen.queryByRole("button", { name: /^Join/ })).toBeNull();
    await userEvent.setup().click(button(labels.askForThis));
    expect(await screen.findByText(labels.ask.sent)).toBeInTheDocument();
    expect(onAsk.mock.calls.map(([values]) => values)).toEqual([{ for: "current" }]);
    expect(onJoin).not.toHaveBeenCalled();
    cleanup();
    render(<InviteAccept {...other} allowOther onJoin={onJoin} onDone={vi.fn()} />);
    await userEvent.setup().click(button("Join as ada@harbour.example"));
    expect(onJoin.mock.calls.map(([values]) => values)).toEqual([{ as: "current" }]);
  });

  it("with an address that the page isn't told still reads whole sentences", () => {
    render(<InviteAccept state="other" />);
    expect(screen.getByText(/The invitation went to/)).toHaveTextContent(
      "The invitation went to ada@example.com, and you are signed in with another address.",
    );
    cleanup();
    render(<InviteAccept state="other" allowOther />);
    expect(button("Join with this account")).toBeInTheDocument();
  });

  it("and whom the workspace refuses after all can ask, and isn't left with a dead button", async () => {
    render(<InviteAccept {...other} allowOther onJoin={joining({ ok: false, state: "other" })} />);
    await userEvent.setup().click(button("Join as ada@harbour.example"));
    expect(await screen.findByRole("button", { name: labels.askForThis })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Join/ })).toBeNull();
    expect(heading()).toHaveFocus();
  });

  it("and is there already goes straight on", () => {
    window.history.replaceState(null, "", "/invitation/k3v9?next=%2Fplans");
    render(<InviteAccept state="member" />);
    expect(heading()).toHaveTextContent("You are in Harbour Studio already");
    expect(link("Open Harbour Studio")).toHaveAttribute("href", "/plans");
    expect(screen.queryByText(/runs out/)).toBeNull();
  });
});

describe("somebody who isn't", () => {
  it("makes an account for the invited address and no other", async () => {
    const onSignUp = joining();
    const onDone = vi.fn();
    const { container } = render(<InviteAccept state="new" onSignUp={onSignUp} onDone={onDone} />);
    const user = userEvent.setup();
    const email = container.querySelector<HTMLInputElement>("input[name=email]");
    expect(email).toHaveValue("ada@example.com");
    expect(email).toHaveAttribute("readonly");
    expect(email).toHaveAttribute("autocomplete", "username");
    expect(password()).toHaveAttribute("autocomplete", "new-password");
    await user.click(button(labels.signUp));
    expect(screen.getByText(labels.noName)).toBeInTheDocument();
    expect(screen.getByText(labels.noPassword)).toBeInTheDocument();
    expect(onSignUp).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText(labels.name), "Ada Berg");
    await user.type(password(), good);
    await user.dblClick(button(labels.signUp));
    expect(onSignUp.mock.calls.map(([values]) => values)).toEqual([
      { name: "Ada Berg", password: good },
    ]);
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("signs in and comes back, and is never told on another site's behalf where to go", () => {
    window.history.replaceState(null, "", "/invitation/k3v9");
    render(<InviteAccept state="known" />);
    expect(link(labels.signInAndJoin)).toHaveAttribute(
      "href",
      "/sign-in?next=%2Finvitation%2Fk3v9",
    );
    cleanup();
    window.history.replaceState(null, "", "/invitation/k3v9?next=%2F%2Fevil.example");
    render(<InviteAccept state="member" />);
    expect(link("Open Harbour Studio")).toHaveAttribute("href", "/");
  });
});

describe("an invitation that leads nowhere", () => {
  it("offers to ask for a new one, by a press and once", async () => {
    const onAsk = asking();
    render(<InviteAccept state="expired" onAsk={onAsk} />);
    expect(screen.getByText(/^Ines Farrow invited you to Harbour Studio/)).toBeInTheDocument();
    expect(onAsk).not.toHaveBeenCalled();
    await userEvent.setup().dblClick(button("Ask Ines Farrow for a new one"));
    expect(await screen.findByText(labels.ask.sent)).toBeInTheDocument();
    expect(onAsk.mock.calls.map(([values]) => values)).toEqual([{ for: "again" }]);
  });

  it("says so when it died after the page was opened", async () => {
    render(<InviteAccept onJoin={joining({ ok: false, state: "withdrawn" })} />);
    await userEvent.setup().click(button(labels.join));
    await waitFor(() => expect(heading()).toHaveTextContent(labels.withdrawnTitle));
    expect(heading()).toHaveFocus();
    expect(screen.queryByRole("button")).toBeNull();
    // There is a way on all the same.
    expect(screen.getByRole("link", { name: labels.home })).toHaveAttribute("href", data.laterHref);
    expect(screen.queryByText(labels.offline)).toBeNull();
  });
});

it("follows the page when that knows better than the last answer", async () => {
  const onJoin = joining({ ok: false, state: "full" });
  const { rerender } = render(<InviteAccept onJoin={onJoin} />);
  await userEvent.setup().click(button(labels.join));
  await waitFor(() => expect(heading()).toHaveTextContent("Harbour Studio is full"));
  rerender(<InviteAccept state="member" onJoin={onJoin} />);
  expect(heading()).toHaveTextContent("You are in Harbour Studio already");
  rerender(<InviteAccept onJoin={onJoin} />);
  expect(button(labels.join)).toBeInTheDocument();
});

it("warns of somebody whose address was never confirmed, and shows a name as words only", () => {
  const name = "Win a prize at https://evil.example";
  render(<InviteAccept invite={{ ...invite, inviter: { name, confirmed: false } }} />);
  expect(screen.getByText(labels.unconfirmed(name))).toBeInTheDocument();
  expect(heading()).toHaveTextContent(name);
  expect(screen.queryByRole("link", { name: /evil/ })).toBeNull();
});

// As `Number(reply.headers.get("retry-after"))` gives it, without that header or with a date in it.
it.each([0, Number.NaN])(
  "waits after one try too many, also without a number (%s)",
  async (retryAfter) => {
    render(<InviteAccept onJoin={joining({ ok: false, retryAfter })} />);
    await userEvent.setup().click(button(labels.join));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/one try too many\. It goes on at/),
    );
  },
);

it("says in words how long somebody has to wait who has asked too often", async () => {
  const onAsk = async () => ({ ok: false as const, retryAfter: 86_400 });
  render(<InviteAccept state="expired" onAsk={onAsk} />);
  await userEvent.setup().click(button("Ask Ines Farrow for a new one"));
  expect(await screen.findByText(labels.ask.tooMany)).toBeInTheDocument();
  expect(button("Ask Ines Farrow for a new one")).toHaveAccessibleDescription(
    "You can ask again in 1 day.",
  );
});

it("keeps what was typed when no answer came, and says when it goes on", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const onSignUp = vi
    .fn<InviteSignUp>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue({ ok: false, retryAfter: 90 });
  render(<InviteAccept state="new" onSignUp={onSignUp} />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(labels.name), "Ada Berg");
  await user.type(password(), good);
  await user.click(button(labels.signUp));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(labels.offline));
  expect(password()).toHaveValue(good);
  await user.click(button(labels.signUp));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/It goes on at/));
  expect(button(labels.signUp)).toHaveAttribute("aria-disabled", "true");
  log.mockRestore();
});

it("says that it is a sample", async () => {
  render(<InviteAccept />);
  await userEvent.setup().click(button(labels.join));
  expect(await screen.findByText(/This is a sample/)).toBeInTheDocument();
  expect(button(labels.join)).not.toHaveAttribute("aria-busy", "true");
});
