// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { NewPassword, type NewPasswordProps } from "./new-password";
import * as data from "./new-password-data";
import type { NewPasswordAction, NewPasswordAnswer, NewPasswordLink } from "./new-password-form";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

const { labels } = data;

testSectionContract(NewPassword, {
  level: 1,
  looks: [
    { errand: "Ines asks you into Harbour Studio", title: "Choose a password", devices: 0 },
    { dead: "expired" },
    { dead: "used", onNewLink: async () => ({ ok: true }) },
    { onCheckLink: () => new Promise(() => {}) },
  ],
  optional: { description: null },
  data,
  // The bars have no name for anybody before something is typed.
  later: [data.strength.name, ...Object.values(data.strength.advice), ...data.strength.levels],
});

const password = () => screen.getByLabelText<HTMLInputElement>(labels.password);
const submit = () => screen.getByRole("button", { name: labels.submit });
const others = () => screen.getByRole("checkbox", { name: labels.signOut });
const title = () => screen.getByRole("heading", { level: 1 });
const good = "otter gravel violin";

async function save(word = good) {
  const user = userEvent.setup();
  await user.type(password(), word);
  await user.click(submit());
  return user;
}

const answering = (answer: NewPasswordAnswer) => vi.fn<NewPasswordAction>(async () => answer);
const looking = (link: NewPasswordLink) => vi.fn(async () => link);

describe("the secret in the page's address", () => {
  it("is taken out at once and handed to the app, with the rest left as it is", async () => {
    window.history.replaceState({ mine: 1 }, "", "/new-password?token=s3cret&next=%2Forders");
    const onCheckLink = looking({ ok: true, account: "ada@example.org" });
    const onSave = answering({ ok: true });
    const onDone = vi.fn();
    render(
      <StrictMode>
        <NewPassword {...{ onCheckLink, onSave, onDone }} />
      </StrictMode>,
    );
    expect(window.location.search).toBe("?next=%2Forders");
    expect(window.history.state).toEqual({ mine: 1 });
    await waitFor(() => expect(title()).toHaveTextContent(data.text.title));
    expect(onCheckLink).toHaveBeenLastCalledWith("s3cret", expect.anything());
    await save();
    expect(onSave.mock.calls[0]?.[0]).toEqual({
      password: good,
      signOutOthers: true,
      token: "s3cret",
    });
    await waitFor(() => expect(onDone).toHaveBeenCalledWith("/orders"));
    expect(document.documentElement.outerHTML).not.toContain("s3cret");
  });

  it("may be missing, if the server has put it away already", async () => {
    const onSave = answering({ ok: true });
    render(<NewPassword account="ada@example.org" onSave={onSave} onDone={() => {}} />);
    await save();
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({ token: null });
  });
});

describe("a dead link", () => {
  it("never shows the form, says why, and has one button", async () => {
    window.history.replaceState(null, "", "/new-password?token=old&next=%2Forders");
    const onCheckLink = looking({ ok: false, dead: "replaced" });
    render(<NewPassword onCheckLink={onCheckLink} />);
    expect(screen.queryByRole("form")).toBeNull();
    expect(title()).toHaveTextContent(labels.checkingTitle);
    await waitFor(() => expect(title()).toHaveTextContent(labels.deadTitle));
    await waitFor(() => expect(title()).toHaveFocus());
    expect(screen.getByText(labels.dead.replaced)).toBeInTheDocument();
    expect(screen.queryByRole("form")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/forgot-password?next=%2Forders");
  });

  it("has a new one sent at one press, if the app can do that", async () => {
    const onNewLink = vi.fn(async () => ({ ok: true }));
    render(<NewPassword dead="expired" token="old" onNewLink={onNewLink} />);
    await userEvent.setup().click(screen.getByRole("button", { name: labels.newLink }));
    expect(await screen.findByText(labels.resend.sent)).toBeInTheDocument();
    expect(onNewLink).toHaveBeenCalledWith("old", expect.anything());
  });

  it("may die while somebody thinks", async () => {
    render(<NewPassword onSave={answering({ ok: false, dead: "expired" })} />);
    await save();
    await waitFor(() => expect(title()).toHaveTextContent(labels.deadTitle));
    await waitFor(() => expect(title()).toHaveFocus());
  });
});

it("looks at the link again if no answer came", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const onCheckLink = vi
    .fn<NonNullable<NewPasswordProps["onCheckLink"]>>()
    .mockRejectedValueOnce(new Error("No network"))
    .mockResolvedValue({ ok: true, account: "ada@example.org", minLength: 8 });
  render(<NewPassword onCheckLink={onCheckLink} />);
  const button = await screen.findByRole("button", { name: labels.checkAgain });
  expect(screen.getByText(labels.checkingFailed)).toBeInTheDocument();
  await userEvent.setup().click(button);
  await waitFor(() => expect(title()).toHaveFocus());
  expect(screen.getByText(labels.hint(8))).toBeInTheDocument();
});

describe("the other devices", () => {
  it("are signed out unless somebody says no, and their number is with the tick", async () => {
    const onSave = answering({ ok: true });
    render(<NewPassword account="ada@example.org" devices={2} onSave={onSave} onDone={() => {}} />);
    expect(others()).toBeChecked();
    expect(others()).toHaveAccessibleDescription(labels.signOutWhy(2));
    await userEvent.setup().click(others());
    await save();
    expect(onSave.mock.calls[0]?.[0]).toMatchObject({ signOutOthers: false });
  });

  it("are never counted without a number of yours, and gone with none", () => {
    render(<NewPassword account="ada@example.org" />);
    expect(others()).toHaveAccessibleDescription(labels.signOutWhy());
    expect(labels.signOutWhy()).not.toMatch(/\d/);
    cleanup();
    render(<NewPassword devices={0} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});

describe("the password", () => {
  it("belongs to an account that password managers can read", () => {
    render(<NewPassword account="ada@example.org" />);
    const username = document.querySelector<HTMLInputElement>("[autocomplete=username]");
    expect(username).toHaveValue("ada@example.org");
    expect(username?.form).toBe(screen.getByRole("form"));
    expect(password()).toHaveAttribute("autocomplete", "new-password");
  });

  it("is refused beside the field and kept, and sent once", async () => {
    const old = "That is the password you have had.";
    const onSave = answering({ ok: false, errors: { password: old } });
    render(<NewPassword onSave={onSave} />);
    const user = await save("short");
    expect(password()).toHaveAccessibleDescription(new RegExp(labels.shortPassword(15)));
    expect(onSave).not.toHaveBeenCalled();
    await user.clear(password());
    await user.type(password(), `${good}{Enter}{Enter}`);
    await waitFor(() => expect(password()).toHaveAccessibleDescription(old));
    expect(password()).toHaveValue(good);
    expect(password()).toHaveFocus();
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("leads to the second step, and an answer that comes too late to nothing", async () => {
    const onDone = vi.fn();
    const answers: (() => void)[] = [];
    const onSave: NewPasswordAction = () =>
      new Promise((done) =>
        answers.push(() => done({ ok: true, data: { href: "/sign-in/code" } })),
      );
    render(<NewPassword onSave={onSave} onDone={onDone} />);
    const user = await save();
    await user.type(password(), "s");
    await act(async () => answers[0]?.());
    expect(onDone).not.toHaveBeenCalled();
    await user.click(submit());
    await act(async () => answers[1]?.());
    expect(onDone).toHaveBeenCalledWith("/sign-in/code");
  });
});

it("says that it is a sample", async () => {
  render(<NewPassword />);
  await save();
  expect(await screen.findByText(/This is a sample: the password was sent nowhere/)).toBeVisible();
});

it("takes the password out of a page that comes back from the browser's memory", async () => {
  render(<NewPassword onSave={answering({ ok: true })} onDone={() => {}} />);
  await save();
  const event = new Event("pageshow");
  Object.assign(event, { persisted: true });
  act(() => void window.dispatchEvent(event));
  expect(password()).toHaveValue("");
});
