// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SignInCard } from "./sign-in-card";
import * as data from "./sign-in-card-data";
import type { SignInAction, SignInAnswer } from "./sign-in-card-form";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

const { labels } = data;

testSectionContract(SignInCard, {
  level: 1,
  looks: [
    { errand: "To open Harbour plan", notice: "You were signed out after a day." },
    { withPassword: false },
  ],
  optional: { signUp: null, legal: null, providers: [], passkey: null, forgotHref: null },
  data,
});

/** What a region says that was there before. */
const said = (role: "alert" | "status") =>
  screen
    .getAllByRole(role)
    .map(({ textContent }) => textContent)
    .join("");

const username = () => screen.getByRole<HTMLInputElement>("textbox", { name: labels.username });
const password = () => screen.getByLabelText<HTMLInputElement>(labels.password);
const submit = () => screen.getByRole("button", { name: labels.submit });

/** Fills in both fields and presses the button. */
async function signIn(name = "ada@example.com", word = "three words here") {
  const user = userEvent.setup();
  await user.clear(username());
  await user.type(username(), name);
  await user.clear(password());
  await user.type(password(), word);
  await user.click(submit());
  return user;
}

const answering = (answer: SignInAnswer) => vi.fn<SignInAction>(async () => answer);

describe("what is sent", () => {
  it("is what stands in the fields, though a password manager filled them in without a word", async () => {
    const onSignIn = answering({ ok: true });
    const onDone = vi.fn();
    render(<SignInCard onSignIn={onSignIn} onDone={onDone} />);
    username().value = "  ada@example.com ";
    password().value = " a space at both ends ";
    fireEvent.submit(screen.getByRole("form"));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith("/"));
    expect(onSignIn.mock.calls[0]?.[0]).toEqual({
      username: "ada@example.com",
      password: " a space at both ends ",
      remember: false,
    });
  });

  it("goes out once, by Enter in either field, however often it is pressed", async () => {
    const onSignIn = vi.fn<SignInAction>(() => new Promise(() => {}));
    render(<SignInCard onSignIn={onSignIn} />);
    const user = userEvent.setup();
    await user.type(username(), "ada@example.com");
    await user.type(password(), "three words here{Enter}{Enter}");
    await user.click(submit());
    expect(onSignIn).toHaveBeenCalledTimes(1);
    expect(submit()).toHaveAttribute("aria-busy", "true");
  });

  it("is nothing while a field is empty, and the words say which", async () => {
    const onSignIn = answering({ ok: true });
    render(<SignInCard onSignIn={onSignIn} />);
    await userEvent.setup().click(submit());
    expect(username()).toHaveAccessibleDescription(labels.noUsername);
    expect(password()).toHaveAccessibleDescription(labels.noPassword);
    expect(username()).toHaveFocus();
    expect(onSignIn).not.toHaveBeenCalled();
  });

  it("never stands in the page's address, not even before the script is there", () => {
    render(<SignInCard />);
    expect(screen.getByRole("form")).toHaveAttribute("method", "post");
  });
});

describe("a pair that doesn't match", () => {
  it("has the same words for an unknown address and a wrong password, under the password", async () => {
    const pages: string[] = [];
    // A server that says too much: what it says of one field alone never reaches the page.
    for (const answer of [
      { ok: false },
      { ok: false, errors: { username: "Nobody has this address." } },
    ] as SignInAnswer[]) {
      render(<SignInCard onSignIn={answering(answer)} />);
      await signIn();
      await waitFor(() => expect(password()).toHaveAccessibleDescription(labels.wrong));
      expect(username()).not.toHaveAttribute("aria-invalid", "true");
      pages.push(document.body.textContent ?? "");
      cleanup();
    }
    expect(pages[0]).toBe(pages[1]);
  });

  it("keeps what was typed, with the password ready to be typed over", async () => {
    render(<SignInCard onSignIn={answering({ ok: false })} />);
    await signIn("ada@example.com", "three wrods here");
    await waitFor(() => expect(password()).toHaveFocus());
    expect(username()).toHaveValue("ada@example.com");
    expect(password()).toHaveValue("three wrods here");
    expect([password().selectionStart, password().selectionEnd]).toEqual([0, 16]);
    // Read by the focus, so no region says it a second time.
    expect(said("alert") + said("status")).not.toContain(labels.wrong);
  });
});

describe("after too many tries", () => {
  it("says when it goes on, sends nothing until then, and says that it does", async () => {
    vi.useFakeTimers({ now: new Date("2026-06-18T14:30:10"), shouldAdvanceTime: true });
    const onSignIn = answering({ ok: false, retryAfter: 90 });
    render(<SignInCard onSignIn={onSignIn} />);
    username().value = "ada@example.com";
    password().value = "three words here";
    fireEvent.submit(screen.getByRole("form"));
    await act(() => vi.advanceTimersByTimeAsync(10));
    const alert = screen.getAllByRole("alert").find(({ textContent }) => textContent);
    expect(alert).toHaveTextContent(/one try too many\. It goes on at 2:32.PM\./);
    expect(submit()).toHaveAttribute("aria-disabled", "true");
    fireEvent.submit(screen.getByRole("form"));
    expect(onSignIn).toHaveBeenCalledTimes(1);
    const words = alert?.textContent;
    await act(() => vi.advanceTimersByTimeAsync(60_000));
    // Nothing runs down in it, or a screen reader would read it each second.
    expect(alert).toHaveTextContent(words as string);
    await act(() => vi.advanceTimersByTimeAsync(31_000));
    expect(alert).toHaveTextContent("");
    expect(screen.getByText(labels.goOn)).toBeInTheDocument();
    expect(submit()).not.toHaveAttribute("aria-disabled", "true");
    expect(password()).toHaveValue("three words here");
  });
});

describe("an answer that comes too late", () => {
  it("changes nothing for somebody who has followed a link or typed on", async () => {
    const onDone = vi.fn();
    const answers: (() => void)[] = [];
    const onSignIn: SignInAction = () =>
      new Promise((done) => answers.push(() => done({ ok: true })));
    render(<SignInCard onSignIn={onSignIn} onDone={onDone} />);
    const user = await signIn();
    const forgot = screen.getByRole("link", { name: labels.forgot });
    forgot.addEventListener("click", (event) => event.preventDefault());
    await user.click(forgot);
    await act(async () => answers[0]?.());
    expect(submit()).not.toHaveAttribute("aria-busy");
    await user.click(submit());
    await user.type(password(), "!");
    await act(async () => answers[1]?.());
    expect(onDone).not.toHaveBeenCalled();
  });

  it("says that none came, in one place", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onSignIn: SignInAction = async () => {
      throw new Error("No network");
    };
    render(<SignInCard onSignIn={onSignIn} />);
    await signIn();
    await waitFor(() => expect(screen.getAllByText(labels.offline)).toHaveLength(1));
    expect(password()).toHaveValue("three words here");
  });
});

describe("where it leads", () => {
  const done = async (address: string, answer: SignInAnswer = { ok: true }) => {
    window.history.replaceState(null, "", address);
    const onDone = vi.fn();
    render(<SignInCard home="/plans" onSignIn={answering(answer)} onDone={onDone} />);
    await signIn();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    cleanup();
    return onDone.mock.calls[0]?.[0];
  };

  it("goes back to the page somebody wanted, and never to another site", async () => {
    expect(await done("/sign-in?next=%2Forders%3Fpage%3D2")).toBe("/orders?page=2");
    expect(await done("/sign-in?next=%2F%2Fevil.example")).toBe("/plans");
    expect(await done("/sign-in?next=https%3A%2F%2Fevil.example")).toBe("/plans");
    expect(await done("/sign-in?next=javascript%3Aalert(1)")).toBe("/plans");
  });

  it("goes to the second step with that page in hand, and never to a script", async () => {
    const step = { ok: true, data: { href: "/sign-in/code" } } as const;
    expect(await done("/sign-in?next=%2Forders", step)).toBe("/sign-in/code?next=%2Forders");
    const script = { ok: true, data: { href: "javascript:alert(1)" } } as const;
    expect(await done("/sign-in", script)).toBe("/plans");
  });

  it("hands the page on to every other way in", () => {
    window.history.replaceState(null, "", "/sign-in?next=%2Forders");
    render(<SignInCard providers={[{ id: "n", name: "Northpass", href: "/api/northpass" }]} />);
    for (const [name, path] of [
      [data.signUp.action, "/sign-up"],
      [labels.forgot, "/forgot-password"],
      ["Continue with Northpass", "/api/northpass"],
    ] as const) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", `${path}?next=%2Forders`);
    }
  });

  it("tells the address to whoever fills in the next page, and keeps it out of the link", async () => {
    const onForgot = vi.fn();
    render(<SignInCard onForgot={onForgot} />);
    const user = userEvent.setup();
    await user.type(username(), "ada@example.com");
    const forgot = screen.getByRole("link", { name: labels.forgot });
    forgot.addEventListener("click", (event) => event.preventDefault());
    await user.click(forgot);
    expect(onForgot).toHaveBeenCalledWith("ada@example.com");
    expect(forgot).toHaveAttribute("href", "/forgot-password");
  });
});

it("says why a passkey led to nothing, in the words of the data file", async () => {
  const passkey = { getSignInOptions: vi.fn(), onCredential: vi.fn() };
  render(<SignInCard passkey={passkey} />);
  // Nothing in jsdom knows of passkeys.
  await userEvent.setup().click(screen.getByRole("button", { name: labels.passkey }));
  await waitFor(() => expect(said("alert")).toContain(labels.passkeyFailures.unsupported));
  expect(said("alert")).toMatch(/^Error: /);
  expect(passkey.getSignInOptions).not.toHaveBeenCalled();
});

describe("the sample", () => {
  it("says that it is one, whatever is pressed", async () => {
    render(<SignInCard />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: labels.passkey }));
    expect(said("status")).toMatch(/This is a sample/);
    cleanup();
    render(<SignInCard />);
    await user.click(screen.getByRole("button", { name: "Continue with Northpass" }));
    expect(said("status")).toMatch(/nobody is signed in/);
  });
});

it("takes the password out of a page that comes back from the browser's memory", async () => {
  render(<SignInCard onSignIn={answering({ ok: true })} onDone={() => {}} />);
  await signIn();
  const event = new Event("pageshow");
  Object.assign(event, { persisted: true });
  act(() => void window.dispatchEvent(event));
  expect(password()).toHaveValue("");
  expect(username()).toHaveValue("ada@example.com");
});

describe("a server without a time to wait", () => {
  // As `Number(reply.headers.get("retry-after"))` gives it, without that header or with a date in it.
  it.each([0, Number.NaN])(
    "says that it was too often and not that the pair is wrong (%s)",
    async (retryAfter) => {
      render(<SignInCard onSignIn={answering({ ok: false, retryAfter })} />);
      await signIn();
      await waitFor(() => expect(said("alert")).toMatch(/one try too many\. It goes on at/));
      expect(screen.queryByText(labels.wrong)).toBeNull();
      expect(submit()).toHaveAttribute("aria-disabled", "true");
    },
  );
});

it("tries again with another address and the same password", async () => {
  const onSignIn = answering({ ok: false });
  render(<SignInCard onSignIn={onSignIn} />);
  const user = await signIn("ada@exmaple.com");
  await waitFor(() => expect(password()).toHaveAccessibleDescription(labels.wrong));
  await user.clear(username());
  await user.type(username(), "ada@example.com{Enter}");
  expect(onSignIn).toHaveBeenCalledTimes(2);
  expect(onSignIn.mock.calls[1]?.[0]).toMatchObject({
    username: "ada@example.com",
    password: "three words here",
  });
});

it("says that a passkey from the suggestions of the address field was refused", async () => {
  const credential = { id: "key", toJSON: () => ({ id: "key" }) };
  const get = vi
    .fn()
    .mockResolvedValueOnce(credential)
    .mockReturnValue(new Promise(() => {}));
  vi.stubGlobal("navigator", { ...navigator, credentials: { get } });
  vi.stubGlobal("PublicKeyCredential", { isConditionalMediationAvailable: async () => true });
  const passkey = {
    getSignInOptions: async () => ({ challenge: "AQI" }),
    onCredential: vi.fn(async () => ({ ok: false as const })),
  };
  render(<SignInCard passkey={passkey} />);
  await waitFor(() => expect(passkey.onCredential).toHaveBeenCalled());
  await waitFor(() => expect(said("alert")).toContain(labels.passkeyFailures.refused));
  vi.unstubAllGlobals();
});
