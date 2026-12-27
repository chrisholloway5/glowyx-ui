// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { type AssistantActions, SettingsAssistant } from "./settings-assistant";
import * as data from "./settings-assistant-data";

afterEach(cleanup);

const { examples, form, labels, memories, models, settings, tools } = {
  ...data,
  form: data.labels.form,
};
const many = Array.from({ length: 30 }, (_, i) => ({
  id: `m${i}`,
  text: `Thing number ${i}`,
  at: "2026-06-01T10:00:00Z",
  chat: { title: i % 2 ? "Boats" : "Sheds", href: `#${i}` },
}));

testSectionContract(SettingsAssistant, {
  landmark: "none",
  level: 2,
  looks: [
    { locked: { reason: "Priyanka has turned it off for everybody." } },
    { settings: { ...settings, isOn: false, remembers: false } },
    { memories: [] },
    { memories: many },
    { replaced: { name: "Quick 2", by: "quick-3", at: "2026-06-01T00:00:00Z" } },
  ],
  data,
  // Only the browser knows that the row names the picker: before that it names itself.
  changing: "[role=combobox]",
  addresses: ["assistant", "instructions", "model", "memory", "tools"],
  later: [
    ...[labels.whenOff, labels.whenLocked, labels.asked, labels.answered, labels.isOlder],
    ...[labels.notTried, labels.noCost, labels.remembersOff, labels.remembersLocked],
    ...[labels.nothing, labels.chatGone, labels.search, labels.saveIt, labels.empty],
    ...[labels.forgotten, labels.changedIt, labels.askAllText, labels.cancel, labels.forgotAll],
    ...[labels.counts, labels.isOff, labels.isOnAgain, labels.error, labels.offline, labels.wait],
    ...[labels.retry, labels.sample, data.question, data.locale, data.timeZone],
    ...[form.saved, form.nothing, form.failed, form.leaveTitle, form.leaveText, form.stay],
    form.leave,
    ...models.flatMap(({ id, name, description, cost, disabledReason }) => [
      ...[id, name, description ?? "", cost, disabledReason ?? ""],
    ]),
    ...tools.map(({ id }) => id),
    ...memories.flatMap(({ id, at }) => [id, at]),
    ...examples.map(({ text }) => text),
    ...Object.values(settings.tools),
  ],
});

const actionsWith = (own: Partial<AssistantActions> = {}): AssistantActions => ({
  save: async () => {},
  change: async () => {},
  forget: async () => {},
  forgetAll: async () => {},
  tryIt: async () => ({ ok: true, data: { answer: "Two things." } }),
  ...own,
});
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const toggle = (name: string) => screen.getByRole("switch", { name });
const group = (name: string) => within(screen.getByRole("radiogroup", { name }));
const rows = () => [...document.querySelectorAll<HTMLElement>("[data-memory]")];
const [first] = memories as [data.Memory];

describe("on or off", () => {
  it("ends it with one press, says what stays, and leaves the memory in reach", async () => {
    const save = vi.fn(async () => {});
    render(<SettingsAssistant actions={actionsWith({ save })} />);
    const user = userEvent.setup();
    await user.click(toggle(labels.isOn));
    expect(save).toHaveBeenCalledWith({ isOn: false }, expect.anything());
    expect(await screen.findByText(labels.isOff)).toBeVisible();
    expect(screen.queryByRole("heading", { name: labels.tools })).toBeNull();
    expect(screen.queryByRole("heading", { name: labels.instructions })).toBeNull();
    expect(screen.getByText(first.text)).toBeVisible();
    expect(screen.getAllByRole("button", { name: /^Forget “/ })).toHaveLength(memories.length);
  });

  it("is on again when the server didn't turn it off, and says so", async () => {
    const save = async () => ({ ok: false }) as const;
    render(<SettingsAssistant actions={actionsWith({ save })} />);
    await userEvent.setup().click(toggle(labels.isOn));
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    expect(toggle(labels.isOn)).toBeChecked();
    expect(screen.getByRole("heading", { name: labels.tools })).toBeInTheDocument();
  });

  it("explains itself when the workspace has turned it off", async () => {
    const save = vi.fn(async () => {});
    render(
      <SettingsAssistant
        actions={actionsWith({ save })}
        locked={{ reason: "Priyanka has turned it off for everybody." }}
      />,
    );
    const one = toggle(labels.isOn);
    expect(one).not.toBeChecked();
    expect(one).toHaveAccessibleDescription(/Priyanka has turned it off for everybody\./);
    await userEvent.setup().click(one);
    expect(save).not.toHaveBeenCalled();
    // What it knows can still be read, and forgotten.
    expect(screen.getByText(first.text)).toBeInTheDocument();
    expect(toggle(labels.remembers)).not.toBeChecked();
  });

  it("sends the last press after the first is answered, so that none overtakes another", async () => {
    const answers: ((value: { ok: true } | { ok: false }) => void)[] = [];
    const save = vi.fn<AssistantActions["save"]>(() => new Promise((done) => answers.push(done)));
    render(<SettingsAssistant actions={actionsWith({ save })} />);
    const user = userEvent.setup();
    await user.click(toggle(labels.isOn));
    await user.click(toggle(labels.isOn));
    await user.click(toggle(labels.isOn));
    await user.click(toggle(labels.isOn));
    expect(toggle(labels.isOn)).toBeChecked();
    // Another setting has nothing to wait for.
    await user.click(toggle(labels.remembers));
    const sent = () => save.mock.calls.map(([change]) => change);
    expect(sent()).toEqual([{ isOn: false }, { remembers: false }]);
    await act(async () => answers[0]?.({ ok: true }));
    expect(sent()).toEqual([{ isOn: false }, { remembers: false }, { isOn: true }]);
    // It is off on the server, so that is what it goes back to.
    await act(async () => answers[2]?.({ ok: false }));
    expect(toggle(labels.isOn)).not.toBeChecked();
    expect(screen.getByText(labels.offline)).toBeInTheDocument();
  });

  it("doesn't wait for ever for an answer", async () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const save = vi.fn<AssistantActions["save"]>(() => new Promise(() => {}));
    render(<SettingsAssistant actions={actionsWith({ save })} />);
    fireEvent.click(toggle(labels.isOn));
    fireEvent.click(toggle(labels.isOn));
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(save.mock.calls[0]?.[1].signal.aborted).toBe(true);
    expect(save).toHaveBeenLastCalledWith({ isOn: true }, expect.anything());
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(screen.getByText(labels.offline)).toBeInTheDocument();
  });

  it("follows another tab", async () => {
    const page = (isOn: boolean) => (
      <SettingsAssistant actions={actionsWith()} settings={{ ...settings, isOn }} />
    );
    const { rerender } = render(page(true));
    await userEvent.setup().click(toggle(labels.isOn));
    rerender(page(true));
    expect(toggle(labels.isOn)).not.toBeChecked();
    rerender(page(false));
    rerender(page(true));
    expect(toggle(labels.isOn)).toBeChecked();
  });
});

describe("the instructions", () => {
  const manner = () => screen.getByRole("textbox", { name: labels.manner });

  it("are saved together, but only what has changed, and count from the next message", async () => {
    const save = vi.fn(async () => {});
    render(<SettingsAssistant actions={actionsWith({ save })} />);
    const user = userEvent.setup();
    await user.type(manner(), " No jokes.");
    await user.click(button(form.save));
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(
        { manner: `${settings.manner} No jokes.` },
        expect.anything(),
      ),
    );
    expect(await screen.findByText(form.saved, { selector: "[data-slot] *" })).toBeInTheDocument();
  });

  it("take a sentence with one press, and lose it with another", async () => {
    render(<SettingsAssistant actions={actionsWith()} />);
    const user = userEvent.setup();
    const [one, two] = examples as [(typeof examples)[number], (typeof examples)[number]];
    await user.click(button(one.name));
    await user.click(button(two.name));
    expect(manner()).toHaveValue(`${settings.manner}\n${one.text}\n${two.text}`);
    expect(button(one.name)).toHaveAttribute("aria-pressed", "true");
    await user.click(button(one.name));
    expect(manner()).toHaveValue(`${settings.manner}\n${two.text}`);
    expect(button(one.name)).toHaveAttribute("aria-pressed", "false");
  });

  it("can be tried before they are saved, and the answer says when it is older", async () => {
    const save = vi.fn(async () => {});
    const tryIt = vi.fn(actionsWith().tryIt);
    render(<SettingsAssistant actions={actionsWith({ save, tryIt })} />);
    const user = userEvent.setup();
    await user.type(manner(), " No jokes.");
    await user.click(button(labels.tryIt));
    expect(await screen.findByText("Two things.")).toBeInTheDocument();
    expect(tryIt).toHaveBeenCalledWith(
      { about: settings.about, manner: `${settings.manner} No jokes.` },
      expect.anything(),
    );
    expect(save).not.toHaveBeenCalled();
    expect(screen.queryByText(labels.isOlder)).toBeNull();
    await user.type(manner(), " Ever.");
    expect(screen.getByText(labels.isOlder)).toBeInTheDocument();
  });

  it.each([
    [{ ok: true }, labels.notTried],
    [{ ok: false }, labels.notTried],
    [{ ok: false, retryAfter: 20 }, labels.wait],
  ])("that couldn't be tried say so: %o", async (answer, why) => {
    const tryIt = async () => answer as never;
    render(<SettingsAssistant actions={actionsWith({ tryIt })} />);
    await userEvent.setup().click(button(labels.tryIt));
    expect(await screen.findByText(why)).toBeInTheDocument();
  });

  it("aren't sent when they are too long", async () => {
    const save = vi.fn(async () => {});
    render(<SettingsAssistant actions={actionsWith({ save })} maxLength={40} />);
    const user = userEvent.setup();
    await user.type(manner(), " And no jokes at all.");
    await user.click(button(form.save));
    expect(await screen.findAllByText(labels.tooLong(40))).not.toHaveLength(0);
    expect(save).not.toHaveBeenCalled();
  });

  it("stay as they are typed while another tab saves the other text", async () => {
    const page = (about: string) => (
      <SettingsAssistant actions={actionsWith()} settings={{ ...settings, about }} />
    );
    const { rerender } = render(page(settings.about));
    await userEvent.setup().type(manner(), " No jokes.");
    rerender(page("I build boats."));
    expect(screen.getByRole("textbox", { name: labels.about })).toHaveValue("I build boats.");
    expect(manner()).toHaveValue(`${settings.manner} No jokes.`);
  });
});

describe("the model", () => {
  it("says what the chosen one costs, and is saved at once", async () => {
    const save = vi.fn(async () => {});
    render(<SettingsAssistant actions={actionsWith({ save })} />);
    expect(screen.getByText(models[0]?.cost ?? "")).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole("combobox", { name: /Quick 3/ }));
    await user.click(await screen.findByRole("option", { name: /^Thorough 3(?! with)/ }));
    expect(save).toHaveBeenCalledWith({ model: "thorough-3" }, expect.anything());
    expect(await screen.findByText(models[1]?.cost ?? "")).toBeInTheDocument();
    expect(await screen.findByText(labels.counts)).toBeInTheDocument();
  });

  it("that is gone says which one answers in its place", () => {
    const replaced = { name: "Quick 2", by: "quick-3", at: "2026-06-01T00:00:00Z" };
    const { rerender } = render(<SettingsAssistant replaced={replaced} />);
    const words = labels.replaced("Quick 2", "Quick 3", "June 1, 2026");
    expect(screen.getByText(words)).toBeInTheDocument();
    // Whoever has chosen another one since knows it.
    rerender(
      <SettingsAssistant replaced={replaced} settings={{ ...settings, model: "thorough-3" }} />,
    );
    expect(screen.queryByText(words)).toBeNull();
  });
});

describe("the memory", () => {
  it("shows each thing in full, with the chat and the day it came from", () => {
    render(<SettingsAssistant />);
    for (const { text, chat } of memories) {
      const row = rows().find((one) => one.textContent?.includes(text)) as HTMLElement;
      expect(within(row).getByRole("link", { name: chat?.title })).toHaveAttribute("href");
      expect(row).toHaveTextContent(/(May|June) \d+, 2026/);
    }
  });

  it("forgets one, says when that counts, and goes on to the next", async () => {
    const forget = vi.fn(async () => {});
    render(<SettingsAssistant actions={actionsWith({ forget })} />);
    const user = userEvent.setup();
    const [one, two] = screen.getAllByRole("button", { name: /^Forget “/ });
    await user.click(one as HTMLElement);
    expect(forget).toHaveBeenCalledWith(first.id, expect.anything());
    expect(await screen.findByText(labels.forgotten)).toBeInTheDocument();
    expect(screen.queryByText(first.text)).toBeNull();
    await waitFor(() => expect(two).toHaveFocus());
  });

  it("keeps one that the server didn't forget, and says so in its row", async () => {
    const forget = async () => ({ ok: false, message: "It is in use." }) as const;
    render(<SettingsAssistant actions={actionsWith({ forget })} />);
    await userEvent
      .setup()
      .click(screen.getAllByRole("button", { name: /^Forget “/ })[0] as Element);
    expect(await within(rows()[0] as HTMLElement).findByText("It is in use.")).toBeInTheDocument();
    expect(screen.queryByText(labels.forgotten)).toBeNull();
  });

  it("keeps one in sight that is being forgotten, also when it isn't looked for any more", async () => {
    let answer = (_: { ok: false; message: string } | { ok: true }) => {};
    const forget = vi.fn<AssistantActions["forget"]>(() => new Promise((done) => (answer = done)));
    render(<SettingsAssistant memories={many} actions={actionsWith({ forget })} />);
    const user = userEvent.setup();
    const search = screen.getByRole("searchbox", { name: labels.search });
    const [one] = many as [data.Memory];
    const row = () => rows().find(({ dataset }) => dataset.memory === one.id);
    await user.click(screen.getAllByRole("button", { name: /^Forget “/ })[0] as Element);
    await user.type(search, "boats 2");
    expect(await screen.findByText(labels.found(5))).toBeInTheDocument();
    expect(row()).toBeInTheDocument();
    expect(forget.mock.calls[0]?.[1].signal.aborted).toBe(false);
    await act(async () => answer({ ok: false, message: "It is in use." }));
    expect(row()).toHaveTextContent("It is in use.");
    await user.click(within(row() as HTMLElement).getByRole("button", { name: /^Forget “/ }));
    await act(async () => answer({ ok: true }));
    await user.clear(search);
    expect(row()).toBeUndefined();
    expect(button(labels.forgetAll(29))).toBeInTheDocument();
  });

  it("doesn't speak of a change to something that was forgotten meanwhile", async () => {
    let answer = () => {};
    const change = () => new Promise<void>((done) => (answer = done));
    render(<SettingsAssistant actions={actionsWith({ change })} />);
    const user = userEvent.setup();
    await user.click(screen.getAllByRole("button", { name: /^Change “/ })[0] as Element);
    await user.type(within(rows()[0] as HTMLElement).getByRole("textbox"), " Ever.");
    await user.click(within(rows()[0] as HTMLElement).getByRole("button", { name: labels.saveIt }));
    await user.click(within(rows()[0] as HTMLElement).getByRole("button", { name: /^Forget “/ }));
    expect(await screen.findByText(labels.forgotten)).toBeInTheDocument();
    await act(async () => answer());
    expect(screen.getByText(labels.forgotten)).toBeInTheDocument();
    expect(screen.queryByText(labels.changedIt)).toBeNull();
  });

  it("can be put right where it stands", async () => {
    const change = vi.fn(async () => {});
    render(<SettingsAssistant actions={actionsWith({ change })} />);
    const user = userEvent.setup();
    await user.click(screen.getAllByRole("button", { name: /^Change “/ })[0] as Element);
    const box = within(rows()[0] as HTMLElement).getByRole("textbox");
    await user.clear(box);
    await user.type(box, "You work on Fridays.");
    await user.click(within(rows()[0] as HTMLElement).getByRole("button", { name: labels.saveIt }));
    expect(change).toHaveBeenCalledWith(first.id, "You work on Fridays.", expect.anything());
    expect(await screen.findByText(labels.changedIt)).toBeInTheDocument();
    expect(screen.getByText("You work on Fridays.")).toBeInTheDocument();
  });

  it("asks once before it forgets all, and says how many", async () => {
    const forgetAll = vi.fn(async () => {});
    render(<SettingsAssistant actions={actionsWith({ forgetAll })} />);
    const user = userEvent.setup();
    await user.click(button(labels.forgetAll(4)));
    expect(forgetAll).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("dialog", { name: labels.askAll(4) });
    await user.click(within(dialog).getByRole("button", { name: labels.forgetAll(4) }));
    expect(forgetAll).toHaveBeenCalledOnce();
    expect(await screen.findByText(labels.nothing)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Forget/ })).toBeNull();
    await waitFor(() => expect(screen.getByRole("heading", { name: labels.memory })).toHaveFocus());
  });

  it("can be searched when it is long, by the chat as well", async () => {
    render(<SettingsAssistant memories={many} actions={actionsWith()} />);
    expect(rows()).toHaveLength(6);
    const user = userEvent.setup();
    await user.type(screen.getByRole("searchbox", { name: labels.search }), "boats 2");
    // 21, 23, 25, 27 and 29: twelve and the like came from the other chat.
    expect(await screen.findByText(labels.found(5))).toBeInTheDocument();
    expect(rows()).toHaveLength(5);
    // It is all of them that go, and not only what was found.
    expect(button(labels.forgetAll(30))).toBeInTheDocument();
    await user.clear(screen.getByRole("searchbox", { name: labels.search }));
    await user.click(button(labels.showAll(30)));
    expect(rows()).toHaveLength(30);
    await waitFor(() => expect(rows()[6]?.contains(document.activeElement)).toBe(true));
  });

  it("learns nothing new when that is turned off, and forgets nothing by it", async () => {
    const save = vi.fn(async () => {});
    render(<SettingsAssistant actions={actionsWith({ save })} />);
    await userEvent.setup().click(toggle(labels.remembers));
    expect(save).toHaveBeenCalledWith({ remembers: false }, expect.anything());
    expect(screen.getByText(labels.remembersOff)).toBeInTheDocument();
    expect(rows()).toHaveLength(memories.length);
  });
});

describe("the tools", () => {
  it("are chosen one by one, in a group that each one names", async () => {
    const save = vi.fn(async () => {});
    render(<SettingsAssistant actions={actionsWith({ save })} />);
    const [calendar] = tools as [data.AssistantTool];
    const choice = group(calendar.name);
    expect(choice.getByRole("radio", { name: labels.permissions.ask })).toBeChecked();
    await userEvent.setup().click(choice.getByRole("radio", { name: labels.permissions.always }));
    expect(save).toHaveBeenCalledWith({ tools: { calendar: "always" } }, expect.anything());
    expect(await screen.findByText(labels.counts)).toBeInTheDocument();
  });

  it("that delete, send or pay are never offered “Always”, whatever was saved", () => {
    const always = Object.fromEntries(tools.map(({ id }) => [id, "always" as const]));
    render(<SettingsAssistant settings={{ ...settings, tools: always }} />);
    expect(tools.some(({ isRisky }) => isRisky)).toBe(true);
    for (const { name, isRisky } of tools) {
      const choice = group(name);
      const offer = choice.queryByRole("radio", { name: labels.permissions.always });
      if (isRisky) {
        expect(offer).toBeNull();
        expect(choice.getByRole("radio", { name: labels.permissions.ask })).toBeChecked();
      } else expect(offer).toBeChecked();
    }
  });

  it("ask when nobody has decided on them", () => {
    render(<SettingsAssistant settings={{ ...settings, tools: {} }} />);
    for (const { name } of tools) {
      expect(group(name).getByRole("radio", { name: labels.permissions.ask })).toBeChecked();
    }
  });

  it("go back alone when the server refuses one", async () => {
    const save: AssistantActions["save"] = async ({ tools: chosen }) =>
      chosen?.search ? { ok: false, message: "Ask Priyanka." } : undefined;
    render(<SettingsAssistant actions={actionsWith({ save })} />);
    const user = userEvent.setup();
    const [calendar, search] = tools as [data.AssistantTool, data.AssistantTool];
    await user.click(group(calendar.name).getByRole("radio", { name: labels.permissions.never }));
    await user.click(group(search.name).getByRole("radio", { name: labels.permissions.never }));
    expect(await screen.findByText("Ask Priyanka.")).toBeInTheDocument();
    expect(
      group(search.name).getByRole("radio", { name: labels.permissions.always }),
    ).toBeChecked();
    expect(
      group(calendar.name).getByRole("radio", { name: labels.permissions.never }),
    ).toBeChecked();
  });
});
