// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SignUpCard } from "./sign-up-card";
import * as data from "./sign-up-card-data";
import type { SignUpAction, SignUpAnswer } from "./sign-up-card-form";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

const { labels } = data;

testSectionContract(SignUpCard, {
  level: 1,
  looks: [
    { errand: "Ines asks you into Harbour Studio", invitedEmail: "ada@example.com" },
    { closed: { words: "We take nobody new until May.", action: "Ask to join", href: "/ask" } },
    { consent: "I have read the terms and accept them", notice: "Signing up takes a minute." },
  ],
  optional: { description: null, signIn: null, legal: null, news: null, providers: [] },
  data,
  // The bars have no name for anybody before something is typed.
  later: [data.strength.name, ...Object.values(data.strength.advice), ...data.strength.levels],
});

const name = () => screen.getByRole<HTMLInputElement>("textbox", { name: labels.name });
const email = () => screen.getByRole<HTMLInputElement>("textbox", { name: labels.email });
const password = () => screen.getByLabelText<HTMLInputElement>(labels.password);
const submit = () => screen.getByRole("button", { name: labels.submit });
const good = "otter gravel violin";

/** Fills in what is there and presses the button. */
async function signUp({ address = "ada@example.org", word = good } = {}) {
  const user = userEvent.setup();
  await user.type(name(), "Ada Okafor");
  await user.type(email(), address);
  await user.type(password(), word);
  await user.click(submit());
  return user;
}

const answering = (answer: SignUpAnswer) => vi.fn<SignUpAction>(async () => answer);

describe("the fields", () => {
  it("are one for the name, one for the address and one for a new password", () => {
    render(<SignUpCard />);
    const names = [...document.querySelectorAll("input")]
      .map((field) => field.autocomplete)
      .filter(Boolean);
    expect(names).toEqual(["name", "username", "new-password"]);
    expect(password()).toHaveAttribute("passwordrules", "minlength: 15;");
  });

  it("say nothing before somebody leaves them, and nothing of what was passed by", async () => {
    render(<SignUpCard />);
    const user = userEvent.setup();
    await user.click(name());
    await user.tab();
    await user.tab();
    expect(email()).not.toHaveAttribute("aria-invalid");
    await user.type(password(), "short");
    expect(password()).not.toHaveAttribute("aria-invalid");
    await user.click(name());
    await waitFor(() => expect(password()).toHaveAttribute("aria-invalid", "true"));
    expect(password()).toHaveAccessibleDescription(/Make it at least 15 characters long\.$/);
    // It goes with the first letter that mends it.
    await user.type(password(), "e");
    expect(password()).not.toHaveAttribute("aria-invalid");
  });

  it("say what is missing after a press on the button, and send nothing", async () => {
    const onSignUp = answering({ ok: true });
    render(<SignUpCard onSignUp={onSignUp} consent="I accept the terms" />);
    await userEvent.setup().click(submit());
    expect(name()).toHaveAccessibleDescription(labels.noName);
    expect(name()).toHaveFocus();
    expect(email()).toHaveAccessibleDescription(labels.noEmail);
    expect(password()).toHaveAccessibleDescription(new RegExp(`${labels.noPassword}$`));
    expect(
      screen.getByRole("checkbox", { name: "I accept the terms" }),
    ).toHaveAccessibleDescription(labels.noConsent);
    expect(onSignUp).not.toHaveBeenCalled();
  });

  it("refuse a password that is made of what others know", async () => {
    const onSignUp = answering({ ok: true });
    render(<SignUpCard onSignUp={onSignUp} />);
    await signUp({ word: "adaokaforadaokafor" });
    expect(password()).toHaveAccessibleDescription(/names that others know\. Others would guess/);
    expect(onSignUp).not.toHaveBeenCalled();
  });
});

describe("what is sent", () => {
  it("goes out once, with a news tick that nobody has set for them", async () => {
    const onSignUp = vi.fn<SignUpAction>(() => new Promise(() => {}));
    render(<SignUpCard onSignUp={onSignUp} />);
    expect(screen.getByRole("checkbox", { name: data.text.news })).not.toBeChecked();
    const user = await signUp();
    await user.click(submit());
    expect(onSignUp).toHaveBeenCalledTimes(1);
    expect(onSignUp.mock.calls[0]?.[0]).toEqual({
      name: "Ada Okafor",
      email: "ada@example.org",
      password: good,
      news: false,
    });
  });

  it("holds the ticks that somebody has set", async () => {
    const onSignUp = answering({ ok: true });
    render(<SignUpCard onSignUp={onSignUp} onDone={() => {}} consent="I accept the terms" />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("checkbox", { name: data.text.news }));
    await user.click(screen.getByRole("checkbox", { name: "I accept the terms" }));
    await signUp();
    expect(onSignUp.mock.calls[0]?.[0]).toMatchObject({ news: true, consent: true });
  });

  it("holds the address of an invitation, which nobody can change", async () => {
    const onSignUp = answering({ ok: true });
    render(<SignUpCard onSignUp={onSignUp} onDone={() => {}} invitedEmail="ada@example.org" />);
    expect(screen.queryByRole("textbox", { name: labels.email })).toBeNull();
    expect(screen.getByRole("form")).toHaveTextContent("ada@example.org");
    const user = userEvent.setup();
    await user.type(name(), "Ada");
    await user.type(password(), `${good}{Enter}`);
    expect(onSignUp.mock.calls[0]?.[0]).toMatchObject({ email: "ada@example.org" });
  });
});

describe("an address that has an account", () => {
  const after = async (answer: SignUpAnswer) => {
    const onDone = vi.fn();
    render(<SignUpCard onSignUp={answering(answer)} onDone={onDone} />);
    await signUp();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    const seen = [onDone.mock.calls[0], document.body.textContent];
    cleanup();
    return seen;
  };

  it("leads to the same page as a new one, which hears the address", async () => {
    const isNew = await after({ ok: true });
    expect(isNew[0]).toEqual(["/check-inbox", { email: "ada@example.org" }]);
    expect(await after({ ok: true, data: {} })).toEqual(isNew);
  });

  it("is named with a way to sign in only if the server tells", async () => {
    window.history.replaceState(null, "", "/sign-up?next=%2Forders");
    render(<SignUpCard onSignUp={answering({ ok: false, taken: true })} />);
    const user = await signUp();
    await waitFor(() => expect(email()).toHaveFocus());
    expect(email()).toHaveAccessibleDescription(labels.taken);
    const link = screen.getByRole("link", { name: labels.takenAction });
    expect(link).toHaveAttribute("href", "/sign-in?next=%2Forders");
    expect(password()).toHaveValue(good);
    await user.type(email(), "x");
    expect(link).not.toBeInTheDocument();
    expect(email()).not.toHaveAttribute("aria-invalid");
  });
});

it("says beside the field what the server has against it, and keeps everything", async () => {
  const leaked = "This password was in a leak.";
  render(<SignUpCard onSignUp={answering({ ok: false, errors: { password: leaked } })} />);
  const user = await signUp();
  await waitFor(() => expect(password()).toHaveFocus());
  expect(password()).toHaveAccessibleDescription(leaked);
  expect(screen.getAllByText(leaked)).toHaveLength(1);
  // The bars would call it strong. They come back with the next letter.
  expect(screen.queryByRole("meter")).toBeNull();
  expect(name()).toHaveValue("Ada Okafor");
  expect(password()).toHaveValue(good);
  await user.type(password(), "s");
  expect(screen.getByRole("meter")).toBeInTheDocument();
});

describe("where it leads", () => {
  const done = async (props: object, answer: SignUpAnswer = { ok: true }) => {
    const onDone = vi.fn();
    render(<SignUpCard home="/plans" onSignUp={answering(answer)} onDone={onDone} {...props} />);
    await signUp();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    cleanup();
    return onDone.mock.calls[0]?.[0];
  };

  it("takes the page somebody wanted along, and never one of another site", async () => {
    window.history.replaceState(null, "", "/sign-up?next=%2Forders");
    expect(await done({})).toBe("/check-inbox?next=%2Forders");
    expect(await done({ inboxHref: null })).toBe("/orders");
    expect(await done({}, { ok: true, data: { href: "/sign-up/team" } })).toBe(
      "/sign-up/team?next=%2Forders",
    );
    window.history.replaceState(null, "", "/sign-up?next=%2F%2Fevil.example");
    expect(await done({})).toBe("/check-inbox");
    expect(await done({ inboxHref: null })).toBe("/plans");
  });
});

it("changes nothing with an answer that comes after somebody has typed on", async () => {
  const onDone = vi.fn();
  let answer = () => {};
  const onSignUp: SignUpAction = () =>
    new Promise((done) => {
      answer = () => done({ ok: true });
    });
  render(<SignUpCard onSignUp={onSignUp} onDone={onDone} />);
  const user = await signUp();
  await user.type(name(), "!");
  expect(submit()).not.toHaveAttribute("aria-busy");
  await act(async () => answer());
  expect(onDone).not.toHaveBeenCalled();
});

it("has no form while it is closed, and neither terms nor ticks", () => {
  const closed = { words: "We take nobody new until May.", action: "Ask to join", href: "/ask" };
  render(<SignUpCard closed={closed} />);
  expect(screen.queryByRole("form")).toBeNull();
  expect(screen.queryByRole("link", { name: "terms" })).toBeNull();
  expect(screen.getByRole("link", { name: "Ask to join" })).toHaveAttribute("href", "/ask");
  expect(screen.getByRole("link", { name: data.signIn.action })).toBeInTheDocument();
});

it("empties only the password on a page that comes back from the browser's memory", async () => {
  render(<SignUpCard onSignUp={answering({ ok: true })} onDone={() => {}} />);
  await signUp();
  const event = new Event("pageshow");
  Object.assign(event, { persisted: true });
  act(() => void window.dispatchEvent(event));
  expect(password()).toHaveValue("");
  expect(name()).toHaveValue("Ada Okafor");
  expect(email()).toHaveValue("ada@example.org");
  expect(submit()).not.toHaveAttribute("aria-busy", "true");
});

it("says that it is a sample, until something is typed again", async () => {
  render(<SignUpCard />);
  fireEvent.click(screen.getByRole("button", { name: "Continue with Northpass" }));
  expect(screen.getByText(/This is a sample/)).toBeInTheDocument();
  await userEvent.setup().type(name(), "A");
  expect(screen.queryByText(/This is a sample/)).toBeNull();
});
