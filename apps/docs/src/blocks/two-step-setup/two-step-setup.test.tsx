// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TwoStepSetup } from "./two-step-setup";
import * as data from "./two-step-setup-data";
import type { TwoStepConfirm, TwoStepStart } from "./two-step-setup-form";
import { codes } from "./two-step-setup-sample";

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

const { labels, text } = data;

testSectionContract(TwoStepSetup, {
  level: 1,
  looks: [
    { daysLeft: 5, errand: "Ines asks you into Harbour Studio" },
    { daysLeft: 0, kinds: ["passkey", "text"] },
    { only: "codes" },
  ],
  optional: { cancelHref: null, description: null },
  data,
});

const uri =
  "otpauth://totp/Tolmere:ada%40example.com?secret=ABCDEFGHIJKLMNOPQRSTUVWX&issuer=Tolmere";
const button = (name: string) => screen.getByRole("button", { name });
const heading = () => screen.getByRole("heading", { level: 1 });
const boxes = () => screen.getAllByRole<HTMLInputElement>("textbox", { name: /^(Code|Digit)/ });
const pick = (name: string) => screen.getByRole("radio", { name });
const starting = () => vi.fn<TwoStepStart>(async () => ({ ok: true, data: { uri } }));
const confirming = (...answers: Awaited<ReturnType<TwoStepConfirm>>[]) =>
  vi.fn<TwoStepConfirm>(async () => (answers.length > 1 ? answers.shift() : answers[0]) as never);
type User = ReturnType<typeof userEvent.setup>;
async function enter(user: User, code: string) {
  await user.click(boxes()[0] as HTMLElement);
  await user.keyboard(code);
}
/** As far as the recovery codes, by an app. */
async function toCodes(user: User) {
  await user.click(button(labels.next));
  await waitFor(() => expect(heading()).toHaveTextContent(labels.appTitle));
  await enter(user, "123456");
  await waitFor(() => expect(heading()).toHaveTextContent(labels.codesTitle));
}

describe("with an app", () => {
  it("asks for a key at a press, and switches nothing on before a right code", async () => {
    const onStart = starting();
    const onConfirm = confirming({ ok: false }, { ok: true, data: { codes } });
    render(<TwoStepSetup onStart={onStart} onConfirm={onConfirm} />);
    const user = userEvent.setup();
    expect(onStart).not.toHaveBeenCalled();
    expect(pick(labels.kinds.app.name)).toBeChecked();
    await user.dblClick(button(labels.next));
    await waitFor(() => expect(heading()).toHaveTextContent(labels.appTitle));
    expect(heading()).toHaveFocus();
    expect(onStart.mock.calls.map(([values]) => values)).toEqual([
      { kind: "app", account: data.account },
    ]);
    expect(screen.getByRole("img", { name: labels.picture })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: labels.key })).toHaveValue(
      "ABCD EFGH IJKL MNOP QRST UVWX",
    );
    for (const link of screen.getAllByRole("link", { name: labels.open })) {
      expect(link).toHaveAttribute("href", uri);
    }
    expect(onConfirm).not.toHaveBeenCalled();
    await enter(user, "111111");
    const group = screen.getByRole("group", { name: labels.code });
    await waitFor(() => expect(group).toHaveAccessibleDescription(/set its clock by itself\.$/));
    await user.keyboard("123456");
    await waitFor(() => expect(heading()).toHaveTextContent(labels.codesTitle));
    expect(heading()).toHaveFocus();
    expect(onConfirm.mock.calls.map(([values]) => values)).toEqual([
      { kind: "app", code: "111111" },
      { kind: "app", code: "123456" },
    ]);
  });

  it("goes back to the choice, and an answer that comes later changes nothing", async () => {
    let yes: (answer: Awaited<ReturnType<TwoStepStart>>) => void = () => {};
    const onStart = vi.fn<TwoStepStart>(
      () =>
        new Promise((done) => {
          yes = done;
        }),
    );
    render(<TwoStepSetup onStart={onStart} onConfirm={confirming({ ok: true })} />);
    const user = userEvent.setup();
    await user.click(button(labels.next));
    await user.click(pick(labels.kinds.text.name));
    expect(onStart.mock.calls[0]?.[1].signal.aborted).toBe(true);
    await act(async () => yes({ ok: true, data: { uri } }));
    expect(heading()).toHaveTextContent(text.title);
    await user.click(button(labels.next));
    expect(heading()).toHaveTextContent(labels.textTitle);
    await user.click(button(labels.other));
    expect(heading()).toHaveTextContent(text.title);
  });

  it("never makes a link of an address that is none for an app", async () => {
    const onStart = vi.fn<TwoStepStart>(async () => ({
      ok: true,
      data: { uri: "javascript:alert(1)?secret=ABCDEFGH" },
    }));
    render(<TwoStepSetup onStart={onStart} onConfirm={confirming({ ok: true })} />);
    await userEvent.setup().click(button(labels.next));
    await waitFor(() => expect(heading()).toHaveTextContent(labels.appTitle));
    expect(screen.queryByRole("link", { name: labels.open })).toBeNull();
  });
});

// As `Number(reply.headers.get("retry-after"))` gives it, without that header or with a date in it.
it.each([0, Number.NaN])(
  "waits after one try too many, also without a number (%s)",
  async (retryAfter) => {
    const user = userEvent.setup();
    const { unmount } = render(
      <TwoStepSetup onStart={starting()} onConfirm={confirming({ ok: false, retryAfter })} />,
    );
    await user.click(button(labels.next));
    await waitFor(() => expect(heading()).toHaveTextContent(labels.appTitle));
    await enter(user, "123456");
    expect(await screen.findByText(/one try too many\. It goes on at/)).toBeInTheDocument();
    expect(boxes()[0]).not.toHaveAttribute("aria-invalid", "true");
    unmount();
    render(<TwoStepSetup only="codes" onMakeCodes={async () => ({ ok: false, retryAfter })} />);
    await user.click(button(labels.makeCodes));
    expect(await screen.findByText(/one try too many\. It goes on at/)).toBeInTheDocument();
  },
);

it("with text messages sends the first code to the number, whole", async () => {
  const onStart = vi.fn<TwoStepStart>(async () => ({ ok: true }));
  const onConfirm = confirming({ ok: false, expired: true });
  render(<TwoStepSetup onStart={onStart} onConfirm={onConfirm} />);
  const user = userEvent.setup();
  await user.click(pick(labels.kinds.text.name));
  await user.click(button(labels.next));
  expect(heading()).toHaveTextContent(labels.textTitle);
  expect(onStart).not.toHaveBeenCalled();
  const field = screen.getByRole("textbox", { name: labels.phone });
  await user.click(button(labels.send));
  expect(field).toHaveAccessibleDescription(labels.noPhone);
  await user.type(field, "07700 900123");
  await user.click(button(labels.send));
  await waitFor(() => expect(heading()).toHaveTextContent(labels.sentTitle));
  expect(onStart.mock.calls.map(([values]) => values)).toEqual([
    { kind: "text", account: data.account, phone: "+447700900123" },
  ]);
  // In Arabic too the plus stands before the digits.
  expect(screen.getByText("+447700900123").closest("bdi")).toHaveAttribute("dir", "ltr");
  await enter(user, "333333");
  expect(await screen.findByText(labels.expired)).toBeInTheDocument();
  expect(onConfirm.mock.calls[0]?.[0]).toEqual({
    kind: "text",
    code: "333333",
    phone: "+447700900123",
  });
});

it("with a passkey says why it led to nothing, in the words of the data file", async () => {
  const passkey = { getCreateOptions: vi.fn(), onCredential: vi.fn() };
  render(<TwoStepSetup passkey={passkey} />);
  const user = userEvent.setup();
  await user.click(pick(labels.kinds.passkey.name));
  await user.click(button(labels.next));
  expect(passkey.getCreateOptions).not.toHaveBeenCalled();
  // Nothing in jsdom knows of passkeys.
  await user.click(button(labels.make));
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent(labels.passkeyFailures.unsupported),
  );
});

describe("the recovery codes", () => {
  it("go into a file with the account and the day", async () => {
    vi.setSystemTime(new Date("2026-06-18T12:00:00"));
    const files: Blob[] = [];
    const names: string[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => {
      files.push(blob);
      return "blob:one";
    }) as never;
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download);
    });
    render(
      <TwoStepSetup onStart={starting()} onConfirm={confirming({ ok: true, data: { codes } })} />,
    );
    const user = userEvent.setup();
    await toCodes(user);
    const rows = within(screen.getByRole("list", { name: labels.list })).getAllByRole("listitem");
    expect(rows.map((row) => row.querySelector("bdi")?.textContent)).toEqual(codes);
    await user.click(button(labels.download));
    expect(names).toEqual(["tolmere-recovery-codes.txt"]);
    const written = await new Promise<string>((done) => {
      const reader = new FileReader();
      reader.onload = () => done(String(reader.result));
      reader.readAsText(files[0] as Blob);
    });
    expect(written).toContain("ada@example.com, June 18, 2026");
    for (const code of codes) expect(written).toContain(code);
    vi.useRealTimers();
  });

  it("aren't skipped: the button says why, and leaving asks", async () => {
    const onDone = vi.fn();
    window.history.replaceState(null, "", "/two-step/set-up?next=%2Forders");
    render(
      <>
        <a href="/elsewhere">Elsewhere</a>
        <TwoStepSetup
          onStart={starting()}
          onConfirm={confirming({ ok: true, data: { codes } })}
          onDone={onDone}
        />
      </>,
    );
    const user = userEvent.setup();
    await toCodes(user);
    await user.click(button(labels.finish));
    expect(screen.getByText(labels.notSaved)).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    await user.click(screen.getByRole("link", { name: "Elsewhere" }));
    const dialog = await screen.findByRole("alertdialog", { name: labels.leave.title });
    await user.click(within(dialog).getByRole("button", { name: labels.leave.cancel }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await user.click(screen.getByRole("checkbox", { name: labels.saved }));
    // It fades away first.
    await waitFor(() => expect(screen.queryByText(labels.notSaved)).toBeNull());
    await user.click(button(labels.finish));
    expect(onDone.mock.calls).toEqual([["/orders"]]);
    // Whoever comes back with the back button doesn't find them again.
    expect(heading()).toHaveTextContent(labels.doneTitle);
    expect(screen.queryByText(codes[0] as string)).toBeNull();
  });

  it.each([undefined, "codes" as const])(
    "are gone from a page that comes back from the browser's memory (%s)",
    async (only) => {
      const yes = async () => ({ ok: true as const, data: { codes } });
      render(<TwoStepSetup only={only} onStart={starting()} onConfirm={yes} onMakeCodes={yes} />);
      const user = userEvent.setup();
      if (only) await user.click(button(labels.makeCodes));
      else await toCodes(user);
      expect(await screen.findByText(codes[0] as string)).toBeInTheDocument();
      const event = Object.assign(new Event("pageshow"), { persisted: true });
      act(() => void window.dispatchEvent(event));
      expect(screen.queryByText(codes[0] as string)).toBeNull();
      // The next thing to do is to make new ones, while the account is still open.
      if (only) expect(button(labels.makeCodes)).toBeInTheDocument();
      else expect(heading()).toHaveTextContent(labels.leftTitle);
    },
  );

  it("are never said to be in use when none came", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<TwoStepSetup only="codes" onMakeCodes={async () => ({ ok: true })} onDone={vi.fn()} />);
    await userEvent.setup().click(button(labels.makeCodes));
    expect(await screen.findByText(labels.offline)).toBeInTheDocument();
    expect(heading()).toHaveTextContent(labels.newTitle);
    expect(log).toHaveBeenCalled();
  });

  it("that are new warn that the old ones stop working, and are made by a press", async () => {
    const onMakeCodes = vi.fn(async () => ({ ok: true as const, data: { codes } }));
    render(<TwoStepSetup only="codes" onMakeCodes={onMakeCodes} />);
    expect(screen.getByText(labels.new)).toBeInTheDocument();
    expect(onMakeCodes).not.toHaveBeenCalled();
    await userEvent.setup().dblClick(button(labels.makeCodes));
    await waitFor(() => expect(heading()).toHaveTextContent(labels.codesTitle));
    expect(screen.getByText(labels.newCodes)).toBeInTheDocument();
    expect(onMakeCodes).toHaveBeenCalledTimes(1);
  });

  it("are left out for an account that has some", async () => {
    const onDone = vi.fn();
    render(
      <TwoStepSetup onStart={starting()} onConfirm={confirming({ ok: true })} onDone={onDone} />,
    );
    const user = userEvent.setup();
    await user.click(button(labels.next));
    await waitFor(() => expect(heading()).toHaveTextContent(labels.appTitle));
    await enter(user, "123456");
    await waitFor(() => expect(onDone.mock.calls).toEqual([["/"]]));
  });
});

/** From the moment a code or a passkey is with the server, the second step may be on. */
describe("while the server switches it on", () => {
  const later = () => {
    let yes: (answer: Awaited<ReturnType<TwoStepConfirm>>) => void = () => {};
    const ask = vi.fn(
      (..._: unknown[]) =>
        new Promise<Awaited<ReturnType<TwoStepConfirm>>>((done) => {
          yes = done;
        }),
    );
    return { ask, answer: (one: Parameters<typeof yes>[0]) => act(async () => yes(one)) };
  };

  it("there is no way back, and the codes are shown whatever was pressed", async () => {
    const { ask, answer } = later();
    render(<TwoStepSetup onStart={starting()} onConfirm={ask} />);
    const user = userEvent.setup();
    await user.click(button(labels.next));
    await waitFor(() => expect(heading()).toHaveTextContent(labels.appTitle));
    await enter(user, "123456");
    expect(button(labels.other)).toHaveAttribute("aria-disabled", "true");
    await user.click(button(labels.other));
    expect(heading()).toHaveTextContent(labels.appTitle);
    await answer({ ok: true, data: { codes } });
    expect(heading()).toHaveTextContent(labels.codesTitle);
    expect(screen.getByText(codes[0] as string)).toBeInTheDocument();
  });

  it.each([
    ["a link waits for the answer, and is asked about the codes", undefined],
    ["new codes hold it just the same", "codes" as const],
  ])("%s", async (_, only) => {
    const { ask, answer } = later();
    render(
      <>
        <a href="/elsewhere">Elsewhere</a>
        <TwoStepSetup only={only} onStart={starting()} onConfirm={ask} onMakeCodes={ask as never} />
      </>,
    );
    const user = userEvent.setup();
    if (only) await user.click(button(labels.makeCodes));
    else {
      await user.click(button(labels.next));
      await waitFor(() => expect(heading()).toHaveTextContent(labels.appTitle));
      await enter(user, "123456");
    }
    await user.click(screen.getByRole("link", { name: "Elsewhere" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await answer({ ok: true, data: { codes } });
    const dialog = await screen.findByRole("alertdialog", { name: labels.leave.title });
    await user.click(within(dialog).getByRole("button", { name: labels.leave.cancel }));
    await waitFor(() => expect(heading()).toHaveTextContent(labels.codesTitle));
    expect(screen.getByText(codes[0] as string)).toBeInTheDocument();
  });

  /** A browser whose window for passkeys answers when it is told to. */
  const passkeys = () => {
    let give: () => void = () => {};
    const forget = vi.fn(async () => {});
    vi.stubGlobal("navigator", {
      ...navigator,
      credentials: {
        create: () =>
          new Promise((done) => {
            give = () => done({ id: "key", toJSON: () => ({ id: "key" }) });
          }),
      },
    });
    vi.stubGlobal("PublicKeyCredential", { signalUnknownCredential: forget });
    const getCreateOptions = async () => ({
      challenge: "AQI",
      rp: { name: "Tolmere" },
      user: { id: "Aw", name: "ada", displayName: "Ada" },
      pubKeyCredParams: [],
    });
    return { getCreateOptions, forget, give: () => act(async () => give()) };
  };
  const toPasskey = async (user: User) => {
    await user.click(pick(labels.kinds.passkey.name));
    await user.click(button(labels.next));
    await user.click(button(labels.make));
  };

  it("a passkey shows its codes, and one that nobody waits for is never handed over", async () => {
    const { getCreateOptions, forget, give } = passkeys();
    const { ask, answer } = later();
    render(<TwoStepSetup passkey={{ getCreateOptions, onCredential: ask as never }} />);
    const user = userEvent.setup();
    await toPasskey(user);
    // The browser's own window is still open: nothing has happened yet.
    await user.click(button(labels.other));
    expect(heading()).toHaveTextContent(text.title);
    await give();
    expect(ask).not.toHaveBeenCalled();
    expect(forget).toHaveBeenCalledWith(expect.objectContaining({ credentialId: "key" }));
    await toPasskey(user);
    await give();
    expect(ask).toHaveBeenCalledTimes(1);
    expect(button(labels.other)).toHaveAttribute("aria-disabled", "true");
    await answer({ ok: true, data: { codes } });
    expect(heading()).toHaveTextContent(labels.codesTitle);
  });

  it("a passkey that came too often waits, and an old failure doesn't greet the next try", async () => {
    const { getCreateOptions, give } = passkeys();
    const onCredential = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValue({ ok: false, retryAfter: 90 });
    render(<TwoStepSetup passkey={{ getCreateOptions, onCredential }} />);
    const user = userEvent.setup();
    await toPasskey(user);
    await give();
    const refused = labels.passkeyFailures.refused;
    expect(await screen.findByText(refused)).toBeInTheDocument();
    await user.click(button(labels.other));
    await user.click(button(labels.next));
    expect(screen.queryByText(refused)).toBeNull();
    await user.click(button(labels.make));
    await give();
    expect(await screen.findByText(/one try too many\. It goes on at/)).toBeInTheDocument();
    expect(button(labels.make)).toHaveAttribute("aria-disabled", "true");
  });

  it("a passkey that has to wait keeps the reason that the server gave", async () => {
    const { getCreateOptions, give } = passkeys();
    const onCredential = async () => ({
      ok: false as const,
      message: "Your organisation allows five a day.",
      retryAfter: 90,
    });
    render(<TwoStepSetup passkey={{ getCreateOptions, onCredential }} />);
    await toPasskey(userEvent.setup());
    await give();
    expect(await screen.findByText(/five a day\..*It goes on at/)).toBeInTheDocument();
  });
});

describe("for an account that has to have it", () => {
  it("says how many days are left, and has no way around it on the last", () => {
    render(<TwoStepSetup daysLeft={1} />);
    expect(screen.getByText(labels.required(1))).toBeInTheDocument();
    expect(screen.getByRole("link", { name: labels.cancel })).toHaveAttribute("href", "/settings");
    cleanup();
    // A server that counts on is past the day.
    for (const daysLeft of [0, -3]) {
      render(<TwoStepSetup daysLeft={daysLeft} />);
      expect(screen.getByText(labels.required(0))).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: labels.cancel })).toBeNull();
      cleanup();
    }
  });
});

it("says that it is a sample", async () => {
  render(<TwoStepSetup />);
  const user = userEvent.setup();
  await toCodes(user);
  await user.click(screen.getByRole("checkbox", { name: labels.saved }));
  await user.click(button(labels.finish));
  expect(screen.getByText(/This is a sample/)).toBeInTheDocument();
});
