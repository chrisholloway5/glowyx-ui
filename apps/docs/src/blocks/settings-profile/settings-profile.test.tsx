// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SettingsProfile } from "./settings-profile";
import * as data from "./settings-profile-data";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const { labels, profile } = data;

testSectionContract(SettingsProfile, {
  landmark: "region",
  level: 2,
  looks: [
    { managed: { by: "Harbour Studio", ask: "Tendai Muroyi", fields: ["name", "links", "job"] } },
    { locked: { reason: "Only for reading today" } },
    { handleRestsUntil: "2126-07-02T10:00:00Z", save: "bar" },
  ],
  optional: { description: "", changed: null },
  data,
  addresses: ["picture", "handle"],
  later: [
    labels.noName,
    labels.checking,
    labels.unchecked,
    labels.handleShape,
    labels.linkShape,
    labels.noLinks,
    labels.previewNoName,
    ...[
      labels.saved,
      labels.sample,
      labels.nothing,
      labels.error,
      labels.failed,
      labels.wait,
      labels.invalid,
    ],
    ...[labels.changedElsewhere, labels.takeOver, labels.leaveTitle, labels.leaveText],
    ...[labels.stay, labels.leave, labels.you],
    ...Object.values(labels.upload).filter((one) => typeof one === "string"),
    labels.repeater.undo,
  ],
});

const field = (name: string) => screen.getByLabelText(name);
const card = () => screen.getByRole("figure");
const save = () => screen.getByRole("button", { name: labels.save });
/** Lets a pause in the typing pass, and whatever was answered meanwhile. */
const wait = (time: number) => act(() => vi.advanceTimersByTimeAsync(time));

describe("a field that isn't asked for", () => {
  const { handle: _, job: _job, about: _about, links: _links, ...few } = profile;

  it("isn't there, and neither is it on the card or in what is saved", async () => {
    const onSave = vi.fn(async () => ({ ok: true as const }));
    const check = vi.fn(async () => "free" as const);
    render(<SettingsProfile profile={few} onSave={onSave} onCheckHandle={check} />);
    for (const name of [labels.handle, labels.job, labels.about]) {
      expect(screen.queryByLabelText(name)).toBeNull();
    }
    expect(screen.queryByRole("button", { name: labels.addLink })).toBeNull();
    expect(card()).toHaveTextContent(profile.name);
    expect(card()).not.toHaveTextContent("@");
    await userEvent.type(field(labels.name), "son");
    await userEvent.click(save());
    await screen.findByText(labels.saved);
    expect(onSave).toHaveBeenCalledWith(
      { name: `${profile.name}son`, nickname: profile.nickname },
      expect.anything(),
    );
    expect(check).not.toHaveBeenCalled();
  });

  it("may be any one of them, and the empty ones stay", () => {
    render(<SettingsProfile profile={{ ...few, about: "", links: [] }} />);
    expect(field(labels.about)).toHaveValue("");
    expect(screen.getByRole("button", { name: labels.addLink })).toBeInTheDocument();
    expect(screen.queryByLabelText(labels.job)).toBeNull();
  });
});

describe("the short name", () => {
  it("drops an answer that comes late, for a text that is no longer there", async () => {
    vi.useFakeTimers();
    const answers = new Map<string, (state: "free" | "taken") => void>();
    const signals: AbortSignal[] = [];
    render(
      <SettingsProfile
        onCheckHandle={(handle, { signal }) => {
          signals.push(signal);
          return new Promise((resolve) => answers.set(handle, resolve));
        }}
      />,
    );
    fireEvent.change(field(labels.handle), { target: { value: "tendai" } });
    await wait(500);
    fireEvent.change(field(labels.handle), { target: { value: "ada-b" } });
    await wait(500);
    expect(signals.map(({ aborted }) => aborted)).toEqual([true, false]);
    answers.get("ada-b")?.("free");
    await wait(0);
    answers.get("tendai")?.("taken");
    await wait(0);
    expect(screen.getByText(labels.free("ada-b", "ada"))).toBeInTheDocument();
    expect(field(labels.handle)).not.toHaveAttribute("aria-invalid", "true");
  });

  it("asks once for a word, and never for the own name or one that can't be", async () => {
    vi.useFakeTimers();
    const check = vi.fn(async () => "taken" as const);
    render(<SettingsProfile onCheckHandle={check} />);
    for (const value of ["a", "ad", "ada", "Ada B", "Priya", "Priyanka"]) {
      fireEvent.change(field(labels.handle), { target: { value } });
      await wait(100);
    }
    await wait(1000);
    expect(check).toHaveBeenCalledTimes(1);
    expect(check).toHaveBeenCalledWith("priyanka", expect.anything());
    expect(screen.getByText(labels.taken("priyanka"))).toBeInTheDocument();
    expect(field(labels.handle)).toHaveAttribute("aria-invalid", "true");
    fireEvent.change(field(labels.handle), { target: { value: "ada" } });
    await wait(1000);
    expect(check).toHaveBeenCalledTimes(1);
    expect(screen.getByText(labels.handleHint)).toBeInTheDocument();
  });

  it("sends no name that is taken, and lets Save decide when no answer came", async () => {
    vi.useFakeTimers();
    const onSave = vi.fn(async () => ({ ok: true as const }));
    const check = vi.fn(async (handle: string) => {
      if (handle === "quiet") throw new Error("no answer");
      return "taken" as const;
    });
    render(<SettingsProfile onCheckHandle={check} onSave={onSave} />);
    fireEvent.change(field(labels.handle), { target: { value: "tendai" } });
    await wait(500);
    fireEvent.click(save());
    await wait(100);
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.change(field(labels.handle), { target: { value: "quiet" } });
    await wait(500);
    expect(screen.getByText(labels.unchecked)).toBeInTheDocument();
    fireEvent.click(save());
    await wait(100);
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});

describe("a short name that rests", () => {
  it("can be changed from its moment on, without a new page", async () => {
    vi.useFakeTimers();
    vi.setSystemTime("2026-07-02T09:59:00Z");
    render(<SettingsProfile handleRestsUntil="2026-07-02T10:00:00Z" />);
    expect(field(labels.handle)).toHaveAttribute("readonly");
    expect(screen.getByText(labels.handleRests("July 2, 2026"))).toBeInTheDocument();
    await wait(61_000);
    expect(field(labels.handle)).not.toHaveAttribute("readonly");
    expect(screen.getByText(labels.handleHint)).toBeInTheDocument();
  });
});

describe("the fields and the card beside them", () => {
  it("shows what is typed at once, and the initials once the picture is gone", async () => {
    const user = userEvent.setup();
    render(<SettingsProfile profile={{ ...profile, picture: "/ada.webp" }} />);
    await user.clear(field(labels.name));
    expect(within(card()).getByText(labels.previewNoName)).toBeInTheDocument();
    await user.type(field(labels.name), "Mara Lind");
    expect(within(card()).getByText("Mara Lind")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: labels.upload.remove }));
    expect(within(card()).getByText("ML")).toBeInTheDocument();
  });

  it("keeps all of a long text that is pasted, says how much is too much, and sends none of it", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => {});
    render(<SettingsProfile onSave={onSave} />);
    const about = field(labels.about);
    await user.clear(about);
    await user.click(about);
    await user.paste("a".repeat(200));
    expect(about).toHaveValue("a".repeat(200));
    expect(screen.getAllByText(labels.aboutLeft(-40))[0]).toBeInTheDocument();
    await user.click(save());
    expect(await screen.findByText(labels.tooLong(40))).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("adds a link and takes one away, and the card follows", async () => {
    const user = userEvent.setup();
    render(<SettingsProfile profile={{ ...profile, links: ["https://www.ada-berg.example/"] }} />);
    expect(within(card()).getByText("ada-berg.example")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: labels.addLink }));
    await user.keyboard("tolmere.example");
    expect(within(card()).getByText("tolmere.example")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: labels.repeater.remove(`${labels.link} 1`) }),
    );
    expect(within(card()).queryByText("ada-berg.example")).not.toBeInTheDocument();
  });
});

describe("saving", () => {
  it("hands over all fields, and the picture only if it was touched", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => ({ ok: true as const }));
    render(<SettingsProfile profile={{ ...profile, picture: "/ada.webp" }} onSave={onSave} />);
    await user.type(field(labels.job), "!");
    await user.click(save());
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const { picture: _, ...rest } = profile;
    expect(onSave).toHaveBeenLastCalledWith({ ...rest, job: `${profile.job}!` }, expect.anything());
    expect(await screen.findByText(labels.saved, { selector: "[data-slot] *" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: labels.upload.remove }));
    await user.click(save());
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ picture: null }),
      expect.anything(),
    );
  });

  it("sends a removed picture once, and not with every later save", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => ({ ok: true as const }));
    render(<SettingsProfile profile={{ ...profile, picture: "/ada.webp" }} onSave={onSave} />);
    await user.click(screen.getByRole("button", { name: labels.upload.remove }));
    await user.click(save());
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(labels.saved, { selector: "[data-slot] *" })).toBeVisible();
    expect(screen.queryByRole("button", { name: labels.upload.remove })).not.toBeInTheDocument();
    await user.click(save());
    expect(await screen.findByText(labels.nothing, { selector: "[data-slot] *" })).toBeVisible();
    await user.type(field(labels.job), "!");
    await user.click(save());
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    expect(onSave.mock.lastCall?.at(0)).not.toHaveProperty("picture");
  });

  it("sends a short name in small letters, however it was typed", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => ({ ok: true as const }));
    render(<SettingsProfile onSave={onSave} onCheckHandle={async () => "free"} />);
    await user.clear(field(labels.handle));
    await user.type(field(labels.handle), "Mara-Lind{Enter}");
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ handle: "mara-lind" }),
      expect.anything(),
    );
    await waitFor(() => expect(field(labels.handle)).toHaveValue("mara-lind"));
    await user.click(save());
    expect(await screen.findByText(labels.nothing, { selector: "[data-slot] *" })).toBeVisible();
  });

  it("goes on from what was saved when the page hands over the same in a new object", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => ({ ok: true as const }));
    const { container, rerender } = render(
      <SettingsProfile onSave={onSave} onCheckHandle={async () => "free"} />,
    );
    await user.type(field(labels.handle), "-b");
    await user.click(save());
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    rerender(
      <SettingsProfile
        profile={{ ...profile }}
        onSave={onSave}
        onCheckHandle={async () => "free"}
      />,
    );
    await user.type(field(labels.job), "!");
    act(() => container.querySelector("form")?.reset());
    await waitFor(() => expect(field(labels.job)).toHaveValue(profile.job));
    expect(field(labels.handle)).toHaveValue("ada-b");
  });

  it("keeps what was typed when it fails, and says so", async () => {
    const user = userEvent.setup();
    render(<SettingsProfile onSave={async () => ({ ok: false })} />);
    await user.type(field(labels.job), "!");
    await user.click(save());
    expect(await screen.findByText(labels.failed)).toBeInTheDocument();
    expect(field(labels.job)).toHaveValue(`${profile.job}!`);
  });

  it("puts what the server says at the field that it is about", async () => {
    const user = userEvent.setup();
    const said = {
      name: "Not that one.",
      handle: "Somebody was faster.",
      "links[0]": "It is gone.",
    };
    render(<SettingsProfile onSave={async () => ({ ok: false, errors: said })} />);
    await user.type(field(labels.job), "!");
    await user.click(save());
    for (const text of Object.values(said)) {
      expect(await screen.findByText(text)).toBeInTheDocument();
    }
    expect(field(labels.name)).toHaveFocus();
    await user.clear(field(labels.name));
    await user.click(save());
    expect(await screen.findByText(labels.noName)).toBeInTheDocument();
  });

  it("says that it is a sample as long as nobody saves", async () => {
    const user = userEvent.setup();
    render(<SettingsProfile />);
    await user.type(field(labels.job), "!");
    await user.click(save());
    expect((await screen.findAllByText(labels.sample, {}, { timeout: 3000 }))[0]).toBeVisible();
    expect(screen.queryByText(/by you/)).not.toBeInTheDocument();
  });
});

describe("links that were changed elsewhere", () => {
  const link = (number: number) =>
    screen.queryByRole("textbox", { name: `${labels.link} ${number}` });
  const theirs = { ...profile, links: [...profile.links, "mill.example"] };

  it("follow as long as nobody has touched them here, so that no save undoes them", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn(async () => ({ ok: true as const }));
    const { rerender } = render(<SettingsProfile onSave={onSave} />);
    rerender(<SettingsProfile onSave={onSave} profile={theirs} />);
    expect(link(3)).toHaveValue("mill.example");
    await user.click(save());
    expect(await screen.findByText(labels.nothing, { selector: "[data-slot] *" })).toBeVisible();
    rerender(<SettingsProfile onSave={onSave} profile={{ ...profile, links: ["a.example"] }} />);
    expect(link(1)).toHaveValue("a.example");
    expect(link(2)).not.toBeInTheDocument();
    await user.type(field(labels.job), "!");
    await user.click(save());
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ links: ["a.example"] }),
      expect.anything(),
    );
  });

  it("are offered to whoever has changed them here too", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SettingsProfile onSave={async () => ({ ok: true })} />);
    await user.type(link(1) as HTMLElement, "/me");
    rerender(<SettingsProfile onSave={async () => ({ ok: true })} profile={theirs} />);
    expect(link(1)).toHaveValue(`${profile.links[0]}/me`);
    expect(link(3)).not.toBeInTheDocument();
    expect(screen.getByText(labels.changedElsewhere)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: labels.takeOver }));
    expect(link(1)).toHaveValue(profile.links[0]);
    expect(link(1)).toHaveFocus();
    expect(link(3)).toHaveValue("mill.example");
    expect(screen.queryByRole("button", { name: labels.takeOver })).not.toBeInTheDocument();
    await user.click(save());
    expect(await screen.findByText(labels.nothing, { selector: "[data-slot] *" })).toBeVisible();
  });

  it("are one's own after a save, also when somebody types on", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SettingsProfile onSave={async () => ({ ok: true })} />);
    await user.type(link(1) as HTMLElement, "/me");
    await user.click(save());
    expect(await screen.findByText(labels.saved, { selector: "[data-slot] *" })).toBeVisible();
    await user.type(link(1) as HTMLElement, "/too");
    const links = [`${profile.links[0]}/me`, profile.links[1] as string];
    rerender(
      <SettingsProfile onSave={async () => ({ ok: true })} profile={{ ...profile, links }} />,
    );
    expect(link(1)).toHaveValue(`${profile.links[0]}/me/too`);
    expect(screen.queryByText(labels.changedElsewhere)).not.toBeInTheDocument();
  });
});

describe("what comes from the company", () => {
  it("can be read and not changed, and says who has set it", () => {
    render(
      <SettingsProfile
        managed={{ by: "Harbour Studio", ask: "Tendai Muroyi", fields: ["name", "picture"] }}
      />,
    );
    expect(screen.getByText(labels.managed("Harbour Studio", "Tendai Muroyi"))).toBeInTheDocument();
    expect(field(labels.name)).toHaveAttribute("readonly");
    expect(field(labels.name)).toHaveAccessibleDescription(labels.managedField("Harbour Studio"));
    expect(field(labels.job)).not.toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: labels.upload.choose })).not.toBeInTheDocument();
  });
});
