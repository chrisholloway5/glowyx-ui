// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ForgotPassword } from "./forgot-password";
import * as data from "./forgot-password-data";
import type { ForgotPasswordAction, ForgotPasswordAnswer } from "./forgot-password-form";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

const { labels } = data;
const { resend } = labels;

testSectionContract(ForgotPassword, {
  level: 1,
  looks: [
    { defaultSent: true, defaultEmail: "ada@example.com", onRequest: async () => ({ ok: true }) },
    {
      errand: "To open Harbour plan",
      notice: "That link has run out.",
      defaultEmail: "a@b.example",
    },
  ],
  optional: { description: null, signIn: null, otherWays: [] },
  data,
});

const email = () => screen.getByRole<HTMLInputElement>("textbox", { name: labels.email });
const title = () => screen.getByRole("heading", { level: 1 });

async function ask(address = "ada@example.com") {
  const user = userEvent.setup();
  await user.clear(email());
  await user.type(email(), address);
  await user.click(screen.getByRole("button", { name: labels.submit }));
  return user;
}

const answering = (answer: ForgotPasswordAnswer) => vi.fn<ForgotPasswordAction>(async () => answer);

describe("the answer", () => {
  it("is the same for every address, also if the server says too much", async () => {
    const pages: (string | null)[] = [];
    for (const answer of [{ ok: true }, { ok: false }, { ok: false, code: "UNKNOWN" }] as const) {
      render(<ForgotPassword onRequest={answering(answer)} />);
      await ask();
      await waitFor(() => expect(title()).toHaveTextContent(labels.sentTitle));
      pages.push(document.body.textContent);
      cleanup();
    }
    expect(pages[0]).toContain("If ada@example.com has an account, a link is on its way.");
    expect(new Set(pages).size).toBe(1);
  });

  it("takes the place of the form, with the focus on its title", async () => {
    render(<ForgotPassword onRequest={answering({ ok: true })} />);
    expect(document.body).toHaveFocus();
    await ask();
    await waitFor(() => expect(title()).toHaveFocus());
    expect(title()).toHaveTextContent(labels.sentTitle);
    expect(screen.queryByRole("form")).toBeNull();
    expect(screen.getByRole("region")).toHaveAccessibleName(labels.sentTitle);
  });

  it("leads back to the address that was typed", async () => {
    render(<ForgotPassword onRequest={answering({ ok: true })} />);
    const user = await ask("ada@exmaple.com");
    await user.click(await screen.findByRole("button", { name: labels.other }));
    expect(email()).toHaveFocus();
    expect(email()).toHaveValue("ada@exmaple.com");
  });
});

describe("the address", () => {
  it("may come from the page before, and stands nowhere in the page's address", async () => {
    const onRequest = answering({ ok: true });
    render(<ForgotPassword onRequest={onRequest} defaultEmail="ada@example.com" />);
    await userEvent.setup().click(screen.getByRole("button", { name: labels.submit }));
    expect(onRequest.mock.calls[0]?.[0]).toEqual({ email: "ada@example.com" });
    expect(window.location.search).toBe("");
  });

  it("is asked for if it is missing or can't be one, and nothing is sent", async () => {
    const onRequest = answering({ ok: true });
    render(<ForgotPassword onRequest={onRequest} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: labels.submit }));
    expect(email()).toHaveAccessibleDescription(labels.noEmail);
    await user.type(email(), "ada{Enter}");
    expect(email()).toHaveAccessibleDescription(labels.invalidEmail);
    expect(onRequest).not.toHaveBeenCalled();
  });
});

describe("a server that has had enough", () => {
  it("says when it goes on, and keeps the address", async () => {
    vi.useFakeTimers({ now: new Date("2026-06-18T14:30:10"), shouldAdvanceTime: true });
    const onRequest = answering({ ok: false, retryAfter: 90 });
    render(<ForgotPassword onRequest={onRequest} defaultEmail="ada@example.com" />);
    const button = screen.getByRole("button", { name: labels.submit });
    await act(async () => button.click());
    expect(screen.getByText(/one try too many\. It goes on at 2:32.PM\./)).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-disabled", "true");
    await act(async () => button.click());
    expect(onRequest).toHaveBeenCalledTimes(1);
    expect(email()).toHaveValue("ada@example.com");
  });

  it("counts for the button that sends again as well", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onRequest = answering({ ok: false, retryAfter: 240 });
    render(<ForgotPassword onRequest={onRequest} defaultEmail="ada@example.com" defaultSent />);
    const button = screen.getByRole("button", { name: resend.again });
    // The first mail has just gone out.
    expect(button).toHaveAttribute("aria-disabled", "true");
    await act(() => vi.advanceTimersByTimeAsync(31_000));
    await act(async () => button.click());
    expect(onRequest.mock.calls[0]?.[0]).toEqual({ email: "ada@example.com" });
    expect(screen.getByText(resend.tooMany)).toBeInTheDocument();
    expect(button).toHaveAccessibleDescription(resend.wait("4 minutes"));
  });
});

it("changes nothing with an answer that comes after somebody has typed on", async () => {
  let answer = () => {};
  const onRequest: ForgotPasswordAction = () =>
    new Promise((done) => {
      answer = () => done({ ok: true });
    });
  render(<ForgotPassword onRequest={onRequest} />);
  const user = await ask();
  await user.type(email(), "x");
  await act(async () => answer());
  expect(title()).toHaveTextContent(data.text.title);
});

it("names other ways, on both steps, and takes the page somebody wanted along", async () => {
  window.history.replaceState(null, "", "/forgot-password?next=%2Forders");
  render(<ForgotPassword onRequest={answering({ ok: true })} />);
  await ask();
  await waitFor(() => expect(title()).toHaveFocus());
  await userEvent.setup().click(screen.getByRole("button", { name: labels.othersTitle }));
  const link = screen.getByRole("link", { name: "Sign in with it" });
  expect(link).toHaveAttribute("href", "/sign-in?next=%2Forders");
  expect(screen.getAllByRole("listitem")).toHaveLength(data.otherWays.length);
});

it("says that the sample sends nothing", async () => {
  render(<ForgotPassword />);
  await ask();
  expect(await screen.findByText(/This is a sample: no email was sent/)).toBeInTheDocument();
});

// As `Number(reply.headers.get("retry-after"))` gives it, without that header or with a date in it.
it.each([0, Number.NaN])(
  "never says that an email is on its way after one try too many (%s)",
  async (retryAfter) => {
    render(<ForgotPassword onRequest={answering({ ok: false, retryAfter })} />);
    await ask();
    expect(await screen.findByText(/one try too many\. It goes on at/)).toBeInTheDocument();
    expect(title()).toHaveTextContent(data.text.title);
  },
);

it("has a whole sentence for a page that was sent without a script and without the address", () => {
  render(<ForgotPassword defaultSent />);
  expect(document.body).toHaveTextContent("If that address has an account, a link is on its way.");
});
