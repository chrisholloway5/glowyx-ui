// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type InviteActions, InviteTeam } from "./invite-team";
import { addressesIn } from "./invite-team-addresses";
import * as data from "./invite-team-data";

afterEach(cleanup);

const { labels, roles, team } = data;
const link = {
  url: "https://tolmere.example/join/harbour/4T7K",
  role: "guest",
  endsAt: "2099-06-25T10:00:00Z",
  used: 2,
  max: 25,
};

testSectionContract(InviteTeam, {
  landmark: "none",
  level: 2,
  looks: [
    { team: { ...team, seats: { total: 20, used: 9 } } },
    { link },
    { layout: "plain", linkDays: null, onLater: () => {} },
    { team: { ...team, seats: null }, link: { ...link, used: 25 } },
  ],
  data,
  addresses: ["invite", "invite-link"],
  later: [
    ...[labels.removed, labels.allRemoved, labels.isThere, labels.editHint, labels.clear].filter(
      (one) => typeof one === "string",
    ),
    ...[labels.notWhole, labels.isMember, labels.isInvited, labels.allWrong, labels.none],
    ...[labels.later, labels.copy, labels.copied, labels.copyFailed, labels.linkName],
    ...[labels.linkOver, labels.linkFull, labels.endLink, labels.linkEnded, labels.error],
    ...[labels.offline, labels.linkOffline, labels.sample, data.defaultRole],
    ...[...team.members, ...team.invited, team.seatPrice.amount, team.seatPrice.currency],
    ...roles.flatMap(({ value, label, text }) => [value, label, text]),
  ],
});

const actionsWith = (own: Partial<InviteActions> = {}): InviteActions => ({
  send: async () => ({ ok: true }),
  makeLink: async () => ({ ok: true, data: link }),
  endLink: async () => {},
  ...own,
});
const field = () => screen.getByRole("textbox", { name: labels.addresses });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const paste = (text: string) =>
  fireEvent.paste(field(), { clipboardData: { getData: () => text } });
const tags = () =>
  [...document.querySelectorAll("[data-slot=tags-input-tag]")].map((tag) => tag.textContent);

describe("what is pasted", () => {
  it.each([
    [
      "a column of a table",
      "ada@a.example\ntendai@b.example\r\n",
      ["ada@a.example", "tendai@b.example"],
    ],
    ["semicolons", "ada@a.example; tendai@b.example;", ["ada@a.example", "tendai@b.example"]],
    [
      "lines of a mail program",
      'Mara L. <mara@example.com>, "Berg, Ada" <ada@example.com>; <kofi@example.com>',
      ["mara@example.com", "ada@example.com", "kofi@example.com"],
    ],
    ["only spaces", "ada@a.example tendai@b.example", ["ada@a.example", "tendai@b.example"]],
    [
      "a link and a full stop",
      "mailto:ada@a.example, tendai@b.example.",
      ["ada@a.example", "tendai@b.example"],
    ],
    ["a name without an address", "Ada Berg, tendai@b.example", ["Ada Berg", "tendai@b.example"]],
  ])("can be %s", (_, text, expected) => {
    expect(addressesIn(text)).toEqual(expected);
  });

  it("becomes one tag for each, and none twice", () => {
    render(<InviteTeam />);
    paste("Mara L. <mara@example.com>\nMARA@example.com\nTheo <theo@example.com>");
    expect(tags()).toHaveLength(2);
    expect(button(labels.send(2))).toBeInTheDocument();
  });
});

describe("sending", () => {
  it("lets the good ones go, and keeps the wrong ones with their reasons", async () => {
    const send = vi.fn(async () => ({ ok: true as const }));
    render(<InviteTeam actions={actionsWith({ send })} />);
    paste("mara@example.com, mara@harbour, ada.berg@example.com, Haruka.Minamide@example.com");
    const user = userEvent.setup();
    expect(screen.getByText(labels.wrong(3))).toBeInTheDocument();
    // Each with its reason, to be read without a pointer.
    expect(screen.getByText(labels.problem("mara@harbour", labels.notWhole))).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: labels.note }), " See you Monday ");
    await user.click(button(labels.send(1)));
    expect(send).toHaveBeenCalledWith(
      { addresses: ["mara@example.com"], role: "editor", note: "See you Monday" },
      expect.anything(),
    );
    expect(await screen.findByText(labels.sent(1))).toBeInTheDocument();
    expect(tags()).toHaveLength(3);
    // Whoever has just been invited isn't invited again.
    paste("mara@example.com, theo@example.com");
    expect(button(labels.send(1))).toBeInTheDocument();
  });

  it("keeps what the server sends back, and says why", async () => {
    const send: InviteActions["send"] = async () => ({
      ok: true,
      data: { refused: { "mara@example.com": "This mailbox is full" } },
    });
    render(<InviteTeam actions={actionsWith({ send })} />);
    paste("mara@example.com, theo@example.com");
    await userEvent.setup().click(button(labels.send(2)));
    expect(await screen.findByText(labels.sentSome(1, 1))).toBeInTheDocument();
    expect(tags()).toEqual([expect.stringContaining("mara@example.com")]);
    expect(document.body).toHaveTextContent("This mailbox is full");
  });

  it("loses nothing when no answer comes", async () => {
    const send = async () => ({ ok: false as const });
    render(<InviteTeam actions={actionsWith({ send })} />);
    paste("mara@example.com, theo@example.com");
    await userEvent.setup().click(button(labels.send(2)));
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    expect(tags()).toHaveLength(2);
  });

  it("sends nothing without an address, says so and goes to the field", async () => {
    const send = vi.fn(async () => ({ ok: true as const }));
    render(<InviteTeam actions={actionsWith({ send })} />);
    await userEvent.setup().click(button(labels.send(0)));
    expect(screen.getByText(labels.none)).toBeInTheDocument();
    expect(field()).toHaveFocus();
    expect(send).not.toHaveBeenCalled();
  });
});

it("says what more seats cost before anything is sent", () => {
  const { rerender } = render(<InviteTeam />);
  paste("mara@example.com, theo@example.com, nobody");
  expect(screen.getByText(labels.cost(2, "$24.00"))).toBeInTheDocument();
  rerender(<InviteTeam team={{ ...team, seats: { total: 10, used: 9 } }} />);
  expect(screen.getByText(labels.cost(1, "$12.00"))).toBeInTheDocument();
  rerender(<InviteTeam team={{ ...team, seats: { total: 20, used: 9 } }} />);
  expect(screen.getByText(labels.free(11))).toBeInTheDocument();
});

describe("the link", () => {
  it("is off until somebody makes one, and off again with one press", async () => {
    const makeLink = vi.fn(actionsWith().makeLink);
    render(<InviteTeam actions={actionsWith({ makeLink })} />);
    const panel = within(screen.getByRole("region", { name: labels.link }));
    expect(panel.queryByRole("textbox")).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(button(labels.makeLink));
    expect(makeLink).toHaveBeenCalledWith({ role: "editor", days: 7 }, expect.anything());
    expect(await panel.findByRole("textbox", { name: labels.linkName })).toHaveValue(link.url);
    expect(screen.getByText(labels.linkFacts("Guest", "June 25, 2099", 2, 25))).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("heading", { name: labels.link })).toHaveFocus());
    await user.click(button(labels.endLink));
    expect(await screen.findByText(labels.linkEnded)).toBeInTheDocument();
    expect(panel.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("that has ended isn't offered for copying", async () => {
    render(<InviteTeam link={{ ...link, endsAt: "2020-01-01T00:00:00Z" }} />);
    expect(await screen.findByText(labels.linkOver)).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: labels.linkName })).not.toBeInTheDocument();
  });
});

it("is closed with the reason, such as an address that isn't confirmed", async () => {
  const send = vi.fn(async () => ({ ok: true as const }));
  render(
    <InviteTeam actions={actionsWith({ send })} locked={{ reason: "Confirm your address." }} />,
  );
  expect(screen.getByText("Confirm your address.")).toBeInTheDocument();
  expect(button(labels.send(0))).toBeDisabled();
  expect(screen.queryByRole("heading", { name: labels.link })).not.toBeInTheDocument();
});
