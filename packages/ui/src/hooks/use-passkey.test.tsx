import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passkeySupport, type UsePasskeyOptions, usePasskey } from "./use-passkey.js";

interface Request {
  quiet: boolean;
  options: CredentialRequestOptions;
  give: (id: string) => Promise<void>;
  fail: (name: string) => Promise<void>;
}

/** The browser's requests, in order. As a browser does, it refuses one while another is open. */
let requests: Request[];
let open: Request | null;
const signal = vi.fn(async () => {});

function browser(suggestions = true) {
  requests = [];
  open = null;
  const request = (options: CredentialRequestOptions) => {
    if (open) return Promise.reject(new DOMException("Pending", "OperationError"));
    return new Promise((resolve, reject) => {
      const settle = (run: () => void) => {
        open = null;
        run();
      };
      const mine: Request = {
        quiet: options.mediation === "conditional",
        options,
        give: (id) => act(async () => settle(() => resolve({ id, toJSON: () => ({ id }) }))),
        fail: (name) => act(async () => settle(() => reject(new DOMException("No", name)))),
      };
      open = mine;
      requests.push(mine);
      options.signal?.addEventListener("abort", () => {
        // Browsers need a moment to let go of it.
        queueMicrotask(() => settle(() => reject(new DOMException("Aborted", "AbortError"))));
      });
    });
  };
  vi.stubGlobal("navigator", {
    ...navigator,
    credentials: { get: vi.fn(request), create: vi.fn(request) },
  });
  vi.stubGlobal("PublicKeyCredential", {
    isConditionalMediationAvailable: async () => suggestions,
    isUserVerifyingPlatformAuthenticatorAvailable: async () => true,
    signalUnknownCredential: signal,
  });
}

beforeEach(() => {
  signal.mockReset();
  browser();
});
afterEach(() => vi.unstubAllGlobals());

const signInOptions = { challenge: "AQI", rpId: "example.com", timeout: 60_000 };

async function use(options: Partial<UsePasskeyOptions> = {}) {
  const getSignInOptions = vi.fn(async () => signInOptions);
  const getCreateOptions = vi.fn(async () => ({
    challenge: "AQI",
    rp: { name: "Example" },
    user: { id: "Aw", name: "ada", displayName: "Ada" },
    pubKeyCredParams: [],
  }));
  const onCredential = vi.fn<UsePasskeyOptions["onCredential"]>(async () => {});
  const onError = vi.fn();
  const hook = await act(async () =>
    renderHook(
      () => usePasskey({ getSignInOptions, getCreateOptions, onCredential, onError, ...options }),
      { wrapper: StrictMode },
    ),
  );
  const signIn = () => act(async () => hook.result.current.signIn());
  const create = () => act(async () => hook.result.current.create());
  return { getSignInOptions, onCredential, onError, signIn, create, ...hook };
}

const at = (index: number) => {
  const request = requests.at(index);
  if (!request) throw new Error(`No request ${index}`);
  return request;
};

function Page() {
  return <p>{usePasskey({ onCredential: async () => {} }).support}</p>;
}

describe("usePasskey", () => {
  it("signs in: buffers go to the browser and JSON to the server, once", async () => {
    const { result, signIn, onCredential } = await use();
    expect(result.current).toMatchObject({ support: "suggestions", pending: false });
    await signIn();
    await signIn();
    expect(requests).toHaveLength(1);
    expect(result.current.pending).toBe(true);
    const challenge = at(0).options.publicKey?.challenge as ArrayBuffer;
    expect([...new Uint8Array(challenge)]).toEqual([1, 2]);

    await at(0).give("key");
    expect(onCredential).toHaveBeenCalledExactlyOnceWith({ id: "key" }, "sign-in");
    expect(result.current).toMatchObject({ pending: false, failure: null });
  });

  it("closes the quiet request for the button, uses its options, and opens it again after a cancel", async () => {
    const { result, signIn, getSignInOptions, onError } = await use({ suggest: true });
    expect(requests.map((each) => each.quiet)).toEqual([true]);
    expect(result.current.pending).toBe(false);

    await signIn();
    expect(at(0).options.signal?.aborted).toBe(true);
    expect(requests.map((each) => each.quiet)).toEqual([true, false]);
    expect(getSignInOptions).toHaveBeenCalledTimes(1);

    await at(1).fail("NotAllowedError");
    expect(result.current).toMatchObject({ pending: false, failure: { kind: "canceled" } });
    expect(requests.map((each) => each.quiet)).toEqual([true, false, true]);
    expect(getSignInOptions).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalled();
  });

  it("signs in from the suggestions, and offers them no more after that", async () => {
    const { onCredential, result } = await use({ suggest: true });
    await at(0).give("key");
    expect(onCredential).toHaveBeenCalledExactlyOnceWith({ id: "key" }, "sign-in");
    expect(result.current.pending).toBe(false);
    expect(requests).toHaveLength(1);
  });

  it("shows the server's refusal and offers the suggestions again", async () => {
    const onCredential = async () => ({ ok: false as const, message: "We don't know this one." });
    const { result } = await use({ suggest: true, onCredential });
    await at(0).give("key");
    expect(result.current.failure).toEqual({
      kind: "refused",
      message: "We don't know this one.",
    });
    expect(requests).toHaveLength(2);
  });

  it("doesn't ask again and again when the quiet request fails at once", async () => {
    const { result } = await use({ suggest: true });
    await at(0).fail("NotAllowedError");
    expect(requests).toHaveLength(1);
    expect(result.current.failure).toBeNull();
  });

  it("reports options that can't be fetched for the quiet request, and doesn't fetch them for ever", async () => {
    // What fetch throws when your own time limit aborts it, here long after the start.
    const error = new DOMException("Too slow", "AbortError");
    const start = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(start);
    const getSignInOptions = vi.fn(async () => {
      if (getSignInOptions.mock.calls.length > 3) return new Promise<never>(() => {});
      clock.mockReturnValue(Date.now() + 5000);
      throw error;
    });
    const { result, onError } = await use({ suggest: true, getSignInOptions });
    clock.mockRestore();
    expect(getSignInOptions).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    expect(result.current.failure).toBeNull();
  });

  it("doesn't sign in with a challenge from before a passkey was made", async () => {
    let hold = false;
    const getSignInOptions = vi.fn(async () =>
      hold ? new Promise<never>(() => {}) : signInOptions,
    );
    const { create, signIn } = await use({ suggest: true, getSignInOptions });
    await create();
    hold = true;
    await at(1).fail("NotAllowedError");
    await signIn();
    // One for the start, one for the suggestions again and one for the button.
    expect(getSignInOptions).toHaveBeenCalledTimes(3);
    expect(requests).toHaveLength(2);
  });

  it("holds one quiet request in a page, and gives it back when a dialog goes", async () => {
    await use({ suggest: true });
    const dialog = await use({ suggest: true });
    expect(at(0).options.signal?.aborted).toBe(true);
    expect(requests).toHaveLength(2);
    await act(async () => dialog.unmount());
    expect(at(1).options.signal?.aborted).toBe(true);
    expect(requests).toHaveLength(3);
    expect(at(2).options.signal?.aborted).toBe(false);
  });

  it.each([
    ["InvalidStateError", "exists", false],
    ["NotSupportedError", "unsupported", false],
    ["SecurityError", "insecure", true],
    ["DataError", "unknown", true],
  ])("says for %s that it is %s", async (name, kind, reported) => {
    const { result, create, onError } = await use();
    await create();
    await at(0).fail(name);
    expect(result.current.failure?.kind).toBe(kind);
    expect(onError).toHaveBeenCalledTimes(reported ? 1 : 0);
  });

  it("knows a window that nobody answered from one that was closed", async () => {
    const { result, signIn } = await use();
    await signIn();
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
    await at(0).fail("NotAllowedError");
    clock.mockRestore();
    expect(result.current.failure?.kind).toBe("timeout");
  });

  it("takes other words, which may depend on what was tried", async () => {
    const labels = { canceled: (action: string) => `Kein Passkey (${action})` };
    const { result, create } = await use({ labels });
    await create();
    await at(0).fail("NotAllowedError");
    expect(result.current.failure?.message).toBe("Kein Passkey (create)");
  });

  it("calls a server that can't be reached unknown, whatever the error's name", async () => {
    const error = new DOMException("Too slow", "TimeoutError");
    const { result, signIn, onError } = await use({
      getSignInOptions: () => Promise.reject(error),
    });
    await signIn();
    expect(result.current).toMatchObject({ pending: false, failure: { kind: "unknown" } });
    expect(onError).toHaveBeenCalledExactlyOnceWith(error);
    expect(requests).toHaveLength(0);
  });

  it("offers nothing without support, and throws nothing", async () => {
    vi.stubGlobal("PublicKeyCredential", undefined);
    const { result, signIn } = await use({ suggest: true });
    expect(result.current.support).toBe("none");
    await signIn();
    expect(result.current.failure?.kind).toBe("unsupported");
    expect(await result.current.forget("key")).toBe(false);
  });

  it("knows that a page without https or with a number for a name has no passkeys", async () => {
    vi.stubGlobal("location", { hostname: "127.0.0.1" });
    const { result, signIn } = await use();
    expect(result.current.support).toBe("none");
    await signIn();
    expect(result.current.failure?.kind).toBe("insecure");
  });

  it("closes the window when the component goes", async () => {
    const { signIn, unmount, onCredential } = await use({ suggest: true });
    await signIn();
    await act(async () => unmount());
    expect(at(-1).options.signal?.aborted).toBe(true);
    expect(requests).toHaveLength(2);
    expect(onCredential).not.toHaveBeenCalled();
  });

  it("tells the browser of a passkey that is gone, or says that it can't", async () => {
    const { result, signIn } = await use();
    expect(await result.current.forget("one")).toBe(true);
    expect(signal).toHaveBeenLastCalledWith({ rpId: "localhost", credentialId: "one" });
    await signIn();
    await at(0).give("key");
    await result.current.forget("two");
    expect(signal).toHaveBeenLastCalledWith({ rpId: "example.com", credentialId: "two" });
    signal.mockRejectedValueOnce(new Error("no"));
    expect(await result.current.forget("three")).toBe(false);
  });

  it("doesn't know the support on a server", () => {
    expect(renderToString(<Page />)).toBe("<p>unknown</p>");
  });
});

it("passkeySupport says how far it goes", async () => {
  expect(await passkeySupport()).toBe("suggestions");
  browser(false);
  expect(await passkeySupport()).toBe("platform");
  vi.stubGlobal("PublicKeyCredential", {});
  expect(await passkeySupport()).toBe("basic");
});
