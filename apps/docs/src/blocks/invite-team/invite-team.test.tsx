// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type InviteActions, InviteTeam } from "./invite-team";
import { addressesIn, checkerOf } from "./invite-team-addresses";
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
    [
      "names with a comma and no quotes, as Outlook writes them",
      "Berg, Ada <ada@example.com>; Muroyi, Tendai <tendai@example.com>",
      ["ada@example.com", "tendai@example.com"],
    ],
    [
      "an address that is its own name",
      "ada@example.com <ada@example.com>, mara@example.com, Theo <theo@example.com>",
      ["ada@example.com", "mara@example.com", "theo@example.com"],
    ],
    ["a name before an address without brackets", "Ada Berg ada@a.example", ["ada@a.example"]],
    [
      "rows of a table with names",
      "Ada Berg\tada@a.example\tLondon\nKofi Mensah\t\tAccra\nTendai\ttendai@b.example\t",
      ["ada@a.example", "Kofi Mensah Accra", "tendai@b.example"],
    ],
    [
      "a sentence",
      "Please ask ada@a.example and tendai@b.example.",
      ["ada@a.example", "tendai@b.example"],
    ],
    [
      "text with marks that nobody sees",
      "\u200bada@a.example\u200b\u00a0; \u202atendai@b.example\u202c\ufeff",
      ["ada@a.example", "tendai@b.example"],
    ],
    [
      "separators of an Asian keyboard",
      "ada@a.example，tendai@b.example；mara＠c.example、theo@d.example",
      ["ada@a.example", "tendai@b.example", "mara@c.example", "theo@d.example"],
    ],
    ["a link with a subject", "mailto:ada@a.example?subject=Hello%20there", ["ada@a.example"]],
    [
      "quotes of a text program",
      "“ada@a.example”, «mara@c.example»",
      ["ada@a.example", "mara@c.example"],
    ],
    ["a name with an apostrophe", "sean.o'brien@a.example", ["sean.o'brien@a.example"]],
    ["the same one twice", "ADA@a.example; ada@a.example", ["ADA@a.example"]],
    ["a bracket that was cut off", "Mara <mara@example.com", ["mara@example.com"]],
    ["an address with a gap, which nobody can guess", "ada @a.example", ["ada @a.example"]],
  ])("can be %s", (_, text, expected) => {
    expect(addressesIn(text)).toEqual(expected);
  });

  it("becomes one tag for each, and none twice", () => {
    render(<InviteTeam />);
    paste("Mara L. <mara@example.com>\nMARA@example.com\nTheo <theo@example.com>");
    expect(tags()).toHaveLength(2);
    expect(button(labels.send(2))).toBeInTheDocument();
  });

  it("is said once, with how many have a problem", async () => {
    render(<InviteTeam />);
    paste("mara@example.com\ntheo@example.com\nkofi@harbour");
    expect(await screen.findByText(labels.added(3, 1))).toBeInTheDocument();
  });

  it("is read at once, whatever stands in it", () => {
    const blanks = " ".repeat(20_000);
    const start = performance.now();
    for (const text of [
      `a${blanks}b`,
      "<".repeat(20_000),
      '"'.repeat(20_000),
      ".".repeat(20_000),
    ]) {
      addressesIn(`${text}x`);
    }
    expect(performance.now() - start).toBeLessThan(500);
  });

  it("can be long, in a company of thousands", () => {
    const many = (count: number, name: string) =>
      Array.from({ length: count }, (_, i) => `${name}.${i}@example.com`);
    const check = checkerOf(
      { members: many(20_000, "member"), invited: many(5000, "guest"), refused: {} },
      labels,
    );
    const start = performance.now();
    const found = addressesIn(many(5000, "MEMBER").join("\n")).map(check);
    expect(found.every((why) => why === labels.isMember)).toBe(true);
    expect(performance.now() - start).toBeLessThan(500);
  });

  it("and what is typed may have a name before it", async () => {
    render(<InviteTeam />);
    await userEvent.setup().type(field(), "Mara Larsen <mara@example.com>{Enter}");
    expect(tags()).toEqual([expect.stringMatching(/^mara@example\.com/)]);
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

  it("tells one that came back by its letters in another case", async () => {
    const send: InviteActions["send"] = async () => ({
      ok: true,
      data: { refused: { "mara@example.com": "This mailbox is full" } },
    });
    render(<InviteTeam actions={actionsWith({ send })} />);
    paste("Mara@Example.com, theo@example.com");
    await userEvent.setup().click(button(labels.send(2)));
    expect(await screen.findByText(labels.sentSome(1, 1))).toBeInTheDocument();
    expect(document.body).toHaveTextContent("This mailbox is full");
  });

  it("calls it no success when all of them come back", async () => {
    const refused = { "mara@example.com": "This mailbox is full" };
    const send: InviteActions["send"] = async () => ({ ok: true, data: { refused } });
    render(<InviteTeam actions={actionsWith({ send })} />);
    paste("mara@example.com, kofi@harbour");
    await userEvent.setup().click(button(labels.send(1)));
    expect(await screen.findByText(labels.noneSent)).toBeInTheDocument();
  });

  it("can try one again that was taken out and put in once more", async () => {
    const refused = { "mara@example.com": "This mailbox is full" };
    const send: InviteActions["send"] = async () => ({ ok: true, data: { refused } });
    render(<InviteTeam actions={actionsWith({ send })} />);
    paste("mara@example.com, theo@example.com");
    const user = userEvent.setup();
    await user.click(button(labels.send(2)));
    await screen.findByText(labels.sentSome(1, 1));
    await user.click(button(labels.remove("mara@example.com")));
    paste("mara@example.com, kofi@harbour");
    expect(button(labels.send(1))).toBeInTheDocument();
  });

  it("invites somebody again once the page says that the invitation is gone", async () => {
    const { rerender } = render(<InviteTeam actions={actionsWith()} />);
    paste("mara@example.com, theo@example.com");
    await userEvent.setup().click(button(labels.send(2)));
    await screen.findByText(labels.sent(2));
    const invited = [...team.invited, "mara@example.com", "theo@example.com"];
    rerender(<InviteTeam actions={actionsWith()} team={{ ...team, invited }} />);
    paste("mara@example.com, kofi@harbour");
    expect(screen.getByText(labels.problem("mara@example.com", labels.isInvited))).toBeVisible();
    // Somebody has taken it back in the list of members.
    rerender(<InviteTeam actions={actionsWith()} team={{ ...team }} />);
    expect(button(labels.send(1))).toBeInTheDocument();
  });

  it("keeps the words that were written while it was sending", async () => {
    let answer = (_: { ok: true }) => {};
    const send = () => new Promise<{ ok: true }>((resolve) => (answer = resolve));
    render(<InviteTeam actions={actionsWith({ send })} />);
    const user = userEvent.setup();
    const note = screen.getByRole("textbox", { name: labels.note });
    paste("mara@example.com, kofi@harbour");
    await user.type(note, "Hello");
    await user.click(button(labels.send(1)));
    await user.type(note, " Theo");
    await act(async () => answer({ ok: true }));
    expect(note).toHaveValue("Hello Theo");
    // Whoever writes isn't taken away from it.
    expect(note).toHaveFocus();
  });

  it.each([
    [{ ok: false, errors: { role: "You can’t give that." } }, "You can’t give that."],
    [{ ok: false, retryAfter: 60 }, labels.wait],
  ] as const)("says why nothing went out: %o", async (refusal, why) => {
    render(<InviteTeam actions={actionsWith({ send: async () => refusal })} />);
    paste("mara@example.com, theo@example.com");
    await userEvent.setup().click(button(labels.send(2)));
    expect(await screen.findByText(why)).toBeInTheDocument();
  });

  it("never gives a role that isn't offered any more", async () => {
    const send = vi.fn(async () => ({ ok: true as const }));
    const guest = roles.filter(({ value }) => value === "guest");
    render(<InviteTeam actions={actionsWith({ send })} roles={guest} />);
    paste("mara@example.com, theo@example.com");
    await userEvent.setup().click(button(labels.send(2)));
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ role: "guest" }),
      expect.anything(),
    );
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

describe("the seats", () => {
  const seats = (total: number, invited: readonly string[] = []) => ({
    ...team,
    invited,
    seats: { total, used: 9 },
  });

  it("say what more of them cost before anything is sent", () => {
    const { rerender } = render(<InviteTeam team={seats(9)} />);
    paste("mara@example.com, theo@example.com, nobody");
    expect(screen.getByText(labels.cost(2, "$24.00"))).toBeInTheDocument();
    rerender(<InviteTeam team={seats(10)} />);
    expect(screen.getByText(labels.cost(1, "$12.00"))).toBeInTheDocument();
    rerender(<InviteTeam team={seats(20)} />);
    expect(screen.getByText(labels.free(11, 0))).toBeInTheDocument();
  });

  it("are held by those who are invited and haven't come", () => {
    const { rerender } = render(<InviteTeam team={seats(11, team.invited)} />);
    paste("mara@example.com, nobody");
    // Two are free, and two people have been promised them.
    expect(screen.getByText(labels.cost(1, "$12.00"))).toBeInTheDocument();
    rerender(<InviteTeam team={seats(20, team.invited)} />);
    expect(screen.getByText(labels.free(9, 2))).toBeInTheDocument();
    // Whoever has come holds none twice.
    rerender(<InviteTeam team={seats(20, [...team.invited, "Ada.Berg@example.com"])} />);
    expect(screen.getByText(labels.free(9, 2))).toBeInTheDocument();
  });

  it("are held by those who were invited a moment ago, also before the page knows", async () => {
    render(<InviteTeam team={seats(10)} actions={actionsWith()} />);
    paste("mara@example.com, nobody");
    await userEvent.setup().click(button(labels.send(1)));
    await screen.findByText(labels.sent(1));
    paste("theo@example.com, nobody2");
    expect(screen.getByText(labels.cost(1, "$12.00"))).toBeInTheDocument();
  });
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

  it("stays when the page draws itself again, and goes with news", async () => {
    const page = (is: typeof link | null) => (
      <InviteTeam actions={actionsWith()} link={is && { ...is }} />
    );
    const old = { ...link, url: "https://tolmere.example/join/harbour/OLD" };
    const { rerender } = render(page(old));
    const user = userEvent.setup();
    await user.click(button(labels.endLink));
    await screen.findByText(labels.linkEnded);
    rerender(page(old));
    expect(button(labels.makeLink)).toBeInTheDocument();
    rerender(page(link));
    expect(screen.getByRole("textbox", { name: labels.linkName })).toHaveValue(link.url);
  });

  it("that was made and didn't come with the answer is told of", async () => {
    const makeLink = async () => ({ ok: true }) as const;
    render(<InviteTeam actions={actionsWith({ makeLink })} />);
    await userEvent.setup().click(button(labels.makeLink));
    expect(await screen.findByText(labels.linkUnknown)).toBeInTheDocument();
  });

  it("that couldn't be made says why, and takes the focus from nobody", async () => {
    let answer = (_: { ok: true; data: typeof link }) => {};
    const makeLink = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, retryAfter: 60 })
      .mockImplementation(() => new Promise((resolve) => (answer = resolve)));
    render(<InviteTeam actions={actionsWith({ makeLink })} />);
    const user = userEvent.setup();
    await user.click(button(labels.makeLink));
    expect(await screen.findByText(labels.wait)).toBeInTheDocument();
    await user.click(button(labels.makeLink));
    field().focus();
    await act(async () => answer({ ok: true, data: link }));
    expect(screen.getByRole("textbox", { name: labels.linkName })).toBeInTheDocument();
    expect(field()).toHaveFocus();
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
  // Nobody fills in what can't be sent.
  expect(field()).toHaveAttribute("readonly");
  paste("mara@example.com, theo@example.com");
  expect(tags()).toHaveLength(0);
  expect(screen.getByRole("textbox", { name: labels.note })).toHaveAttribute("readonly");
  expect(screen.queryByRole("heading", { name: labels.link })).not.toBeInTheDocument();
});
