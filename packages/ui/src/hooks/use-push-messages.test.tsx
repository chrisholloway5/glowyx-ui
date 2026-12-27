import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePushMessages } from "./use-push-messages.js";

/** Bytes 1, 2, 3 and 1, 2, 4 in base64url, as web-push prints a key. */
const key = "AQID";
const otherKey = "AQIE";
const bytes = (first: number, second: number, third: number) =>
  new Uint8Array([first, second, third]);

class Subscription {
  endpoint: string;
  serverKey: BufferSource | undefined;
  active = true;
  unsubscribe = vi.fn(async () => {
    this.active = false;
    return true;
  });
  constructor(endpoint: string, serverKey: BufferSource | undefined) {
    this.endpoint = endpoint;
    this.serverKey = serverKey;
  }
  toJSON(): PushSubscriptionJSON {
    return { endpoint: this.endpoint, keys: { p256dh: "p", auth: "a" } };
  }
  get options() {
    return { applicationServerKey: this.serverKey ?? null };
  }
}

class PushManagerStub {
  subscriptions: Subscription[] = [];
  getSubscription = vi.fn(async () => this.subscriptions.find((one) => one.active) ?? null);
  subscribe = vi.fn(async (options?: PushSubscriptionOptionsInit) => {
    const given = options?.applicationServerKey;
    const made = new Subscription(
      `https://push.example/${this.subscriptions.length}`,
      (given ?? undefined) as BufferSource | undefined,
    );
    this.subscriptions.push(made);
    return made;
  });
}

class Registration {
  pushManager = new PushManagerStub();
}

class Container {
  registration: Registration | undefined;
  ready: Promise<Registration>;
  getRegistration = vi.fn(async () => this.registration);
  constructor(registration: Registration | undefined, ready: Promise<Registration>) {
    this.registration = registration;
    this.ready = ready;
  }
}

interface Page {
  container: Container;
  manager: PushManagerStub;
  ask: ReturnType<typeof vi.fn>;
  permission: { value: NotificationPermission };
}

/** What stands in for window.Notification: a permission that changes, and a question. */
function notificationStub(permission: NotificationPermission, answer: NotificationPermission) {
  const now = { value: permission };
  const ask = vi.fn(async (): Promise<NotificationPermission> => answer);
  // A getter, so that the test can change the permission as the browser's settings do.
  const stub = {
    get permission() {
      return now.value;
    },
    requestPermission: ask,
  };
  return { stub, ask, now };
}

function install(permission: NotificationPermission, answer: NotificationPermission): Page {
  const registration = new Registration();
  const container = new Container(registration, Promise.resolve(registration));
  const { stub, ask, now } = notificationStub(permission, answer);
  Object.defineProperty(window, "PushManager", { value: PushManagerStub, configurable: true });
  Object.defineProperty(window, "Notification", { value: stub, configurable: true });
  Object.defineProperty(navigator, "serviceWorker", { value: container, configurable: true });
  return { container, manager: registration.pushManager, ask, permission: now };
}

/** A page with a worker that is still being registered: `ready` never answers. */
function installWithoutWorker(): Page {
  const container = new Container(undefined, new Promise<Registration>(() => {}));
  const { stub, ask, now } = notificationStub("default", "granted");
  Object.defineProperty(window, "PushManager", { value: PushManagerStub, configurable: true });
  Object.defineProperty(window, "Notification", { value: stub, configurable: true });
  Object.defineProperty(navigator, "serviceWorker", { value: container, configurable: true });
  return { container, manager: new PushManagerStub(), ask, permission: now };
}

afterEach(() => {
  Object.defineProperty(window, "PushManager", { value: undefined, configurable: true });
  Object.defineProperty(window, "Notification", { value: undefined, configurable: true });
  Object.defineProperty(navigator, "serviceWorker", { value: undefined, configurable: true });
  vi.useRealTimers();
});

const use = (
  publicKey: string,
  save: (subscription: PushSubscriptionJSON) => unknown,
  remove?: (endpoint: string) => unknown,
) => renderHook(() => usePushMessages({ publicKey, save, remove }));

/** Lets the first look finish, which has a few answers to wait for. */
async function settle() {
  await act(async () => {
    for (let turn = 0; turn < 10; turn += 1) await Promise.resolve();
  });
}

function seen(visible: boolean) {
  return act(async () => {
    Object.defineProperty(document, "hidden", { value: !visible, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

function Probe() {
  const { status } = usePushMessages({ publicKey: key, save: () => true });
  return <p>{status}</p>;
}

describe("usePushMessages", () => {
  it("is unknown on a server and unsupported where the browser has no push", async () => {
    expect(renderToString(<Probe />)).toBe("<p>unknown</p>");

    install("default", "granted");
    Object.defineProperty(window, "PushManager", { value: undefined, configurable: true });
    const { result, unmount } = use(key, async () => true);
    await settle();
    expect(result.current.status).toBe("unsupported");
    unmount();
  });

  it("is on for a subscription made with the same key, and off for another key", async () => {
    const page = install("granted", "granted");
    page.manager.subscriptions.push(new Subscription("https://push.example/1", bytes(1, 2, 3)));
    const same = use(key, async () => true);
    await settle();
    expect(same.result.current.status).toBe("on");
    same.unmount();

    page.manager.subscriptions.length = 0;
    page.manager.subscriptions.push(new Subscription("https://push.example/2", bytes(1, 2, 3)));
    const other = use(otherKey, async () => true);
    await settle();
    expect(other.result.current.status).toBe("off");
    other.unmount();
  });

  it("asks for the permission inside the press, gives the bytes of the key and saves the JSON", async () => {
    const page = install("default", "granted");
    const save = vi.fn(async () => true);
    const { result, unmount } = use(key, save);
    await settle();

    let answer = false;
    await act(async () => {
      // The question is asked before anything else is awaited, as Safari wants it.
      answer = await result.current.subscribe();
    });
    expect(page.ask).toHaveBeenCalledTimes(1);
    expect(answer).toBe(true);

    expect(page.manager.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: bytes(1, 2, 3),
    });
    expect(save).toHaveBeenCalledWith({
      endpoint: "https://push.example/0",
      keys: { p256dh: "p", auth: "a" },
    });
    expect(result.current).toMatchObject({ status: "on", pending: false, error: null });
    unmount();
  });

  it("is busy while a call is under way, and not after it", async () => {
    install("granted", "granted");
    let release: ((value: boolean) => void) | undefined;
    const gate = new Promise<boolean>((resolve) => {
      release = () => resolve(true);
    });
    const { result, unmount } = use(key, () => gate);
    await settle();

    const pressing = result.current.subscribe();
    await act(async () => {});
    expect(result.current.pending).toBe(true);
    expect(result.current.status).toBe("off");

    await act(async () => {
      release?.(true);
    });
    expect(await pressing).toBe(true);
    expect(result.current.pending).toBe(false);
    unmount();
  });

  it("ends the subscription again and keeps the error when save fails", async () => {
    const page = install("granted", "granted");
    const { result, unmount } = use(key, async () => {
      throw new Error("The server is down.");
    });
    await settle();

    let answer = true;
    await act(async () => {
      answer = await result.current.subscribe();
    });
    expect(answer).toBe(false);
    expect(page.manager.subscriptions.at(0)?.unsubscribe).toHaveBeenCalled();
    expect(result.current).toMatchObject({
      status: "off",
      error: new Error("The server is down."),
    });
    unmount();
  });

  it("keeps a subscription that was there before when save fails", async () => {
    const page = install("granted", "granted");
    const held = new Subscription("https://push.example/held", bytes(1, 2, 3));
    page.manager.subscriptions.push(held);
    page.manager.subscribe.mockResolvedValue(held);
    const { result, unmount } = use(key, async () => {
      throw new Error("The server is down.");
    });
    await settle();
    await act(async () => {
      expect(await result.current.subscribe()).toBe(false);
    });
    // The server knows of it from the last time, and goes on sending.
    expect(held.unsubscribe).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({
      status: "on",
      error: new Error("The server is down."),
    });
    unmount();
  });

  it("is blocked when the answer is no, and off when the question is closed", async () => {
    const denied = install("default", "denied");
    const first = use(key, async () => true);
    await settle();
    let answer = true;
    await act(async () => {
      answer = await first.result.current.subscribe();
    });
    expect(answer).toBe(false);
    expect(first.result.current).toMatchObject({ status: "blocked", error: null });
    first.unmount();

    install("default", "default");
    const second = use(key, async () => true);
    await settle();
    await act(async () => {
      answer = await second.result.current.subscribe();
    });
    expect(answer).toBe(false);
    expect(second.result.current).toMatchObject({ status: "off", error: null });
    second.unmount();
    expect(denied.ask).toHaveBeenCalledTimes(1);
  });

  it("ends the subscription and tells remove, also when remove fails", async () => {
    const page = install("granted", "granted");
    const remove = vi.fn(async () => {
      throw new Error("The server is down.");
    });
    const { result, unmount } = use(key, async () => true, remove);
    await settle();
    await act(async () => {
      await result.current.subscribe();
    });
    const made = page.manager.subscriptions.at(0);

    let answer = false;
    await act(async () => {
      answer = await result.current.unsubscribe();
    });
    expect(answer).toBe(true);
    expect(made?.unsubscribe).toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith("https://push.example/0");
    expect(result.current).toMatchObject({
      status: "off",
      error: new Error("The server is down."),
    });
    unmount();
  });

  it("stays on when the browser can't end it", async () => {
    const page = install("granted", "granted");
    const made = new Subscription("https://push.example/1", bytes(1, 2, 3));
    made.unsubscribe.mockRejectedValue(new Error("No network."));
    page.manager.subscriptions.push(made);
    const { result, unmount } = use(key, async () => true);
    await settle();
    let answer = true;
    await act(async () => {
      answer = await result.current.unsubscribe();
    });
    expect(answer).toBe(false);
    expect(result.current).toMatchObject({ status: "on", error: new Error("No network.") });
    unmount();
  });

  it("ends a subscription with another key before it makes one, and tells the server", async () => {
    const page = install("granted", "granted");
    const old = new Subscription("https://push.example/old", bytes(1, 2, 4));
    page.manager.subscriptions.push(old);
    const remove = vi.fn(async () => {
      throw new Error("The server has never heard of it.");
    });
    const { result, unmount } = use(key, async () => true, remove);
    await settle();
    await act(() => result.current.subscribe());
    expect(old.unsubscribe).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith("https://push.example/old");
    expect(result.current).toMatchObject({ status: "on", error: null });
    unmount();
  });

  it("says the same in two places of a page", async () => {
    install("granted", "granted");
    const header = use(key, async () => true);
    const settings = use(key, async () => true);
    await settle();
    await act(() => settings.result.current.subscribe());
    await settle();
    expect(header.result.current.status).toBe("on");
    await act(() => header.result.current.unsubscribe());
    await settle();
    expect(settings.result.current.status).toBe("off");
    header.unmount();
    settings.unmount();
  });

  it("hears of a permission that changes beside the page, which stays in sight", async () => {
    const page = install("default", "granted");
    const permission = new EventTarget();
    const query = vi.fn(async () => permission);
    Object.defineProperty(navigator, "permissions", { value: { query }, configurable: true });
    const { result, unmount } = use(key, async () => true);
    await settle();
    expect(query).toHaveBeenCalledWith({ name: "notifications" });
    page.permission.value = "denied";
    act(() => void permission.dispatchEvent(new Event("change")));
    await settle();
    expect(result.current.status).toBe("blocked");

    unmount();
    const before = page.container.getRegistration.mock.calls.length;
    permission.dispatchEvent(new Event("change"));
    expect(page.container.getRegistration).toHaveBeenCalledTimes(before);
    Reflect.deleteProperty(navigator, "permissions");
  });

  it("is off in the end when it is turned off in the middle of turning on", async () => {
    install("granted", "granted");
    let release = () => {};
    const save = () =>
      new Promise<void>((resolve) => {
        release = resolve;
      });
    const { result, unmount } = use(key, save);
    await settle();
    const on = result.current.subscribe();
    const off = result.current.unsubscribe();
    await settle();
    await act(async () => {
      release();
      await off;
    });
    expect([await on, await off]).toEqual([true, true]);
    expect(result.current).toMatchObject({ status: "off", pending: false });
    unmount();
  });

  it("doesn't let a look that began before a call have the last word", async () => {
    const page = install("granted", "granted");
    const { result, unmount } = use(key, async () => true);
    await settle();
    let answer: (registration: Registration | undefined) => void = () => {};
    page.container.getRegistration.mockImplementationOnce(
      () => new Promise((resolve) => (answer = resolve)),
    );
    await seen(true);
    await act(() => result.current.subscribe());
    expect(result.current.status).toBe("on");
    await act(async () => answer(undefined));
    expect(result.current.status).toBe("on");
    unmount();
  });

  it("says what is wrong with a key that is none", async () => {
    install("granted", "granted");
    const { result, unmount } = use("no key!", async () => true);
    await settle();
    expect(result.current.status).toBe("off");
    await act(async () => {
      expect(await result.current.subscribe()).toBe(false);
    });
    expect(result.current.error).not.toBeNull();
    unmount();
  });

  it("makes one subscription for two presses", async () => {
    const page = install("default", "granted");
    const { result, unmount } = use(key, async () => true);
    await settle();

    await act(async () => {
      const first = result.current.subscribe();
      const second = result.current.subscribe();
      expect(await first).toBe(true);
      expect(await second).toBe(true);
    });
    expect(page.manager.subscribe).toHaveBeenCalledTimes(1);
    expect(page.ask).toHaveBeenCalledTimes(1);
    expect(result.current.pending).toBe(false);
    unmount();
  });

  it("fails after a moment without a service worker, and doesn't ask for anything", async () => {
    vi.useFakeTimers();
    const page = installWithoutWorker();
    const { result, unmount } = use(key, async () => true);
    await settle();
    expect(result.current.status).toBe("off");

    const pressing = result.current.subscribe();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(result.current.pending).toBe(true);
    let answer = true;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
      answer = await pressing;
    });
    expect(answer).toBe(false);
    expect(result.current.error?.message).toContain("service worker");
    expect(page.ask).not.toHaveBeenCalled();
    expect(result.current.status).toBe("off");
    unmount();
  });

  it("looks again when the page is seen again, and sets nothing after unmounting", async () => {
    const page = install("default", "granted");
    const { result, unmount } = use(key, async () => true);
    await settle();
    expect(result.current.status).toBe("off");

    // People say no in the browser's settings, away from the page.
    page.permission.value = "denied";
    const before = page.container.getRegistration.mock.calls.length;
    await seen(true);
    await settle();
    expect(page.container.getRegistration.mock.calls.length).toBeGreaterThan(before);
    expect(result.current.status).toBe("blocked");

    unmount();
    page.permission.value = "granted";
    await seen(true);
    expect(result.current.status).toBe("blocked");
    expect(page.container.getRegistration).toHaveBeenCalled();
  });

  it("holds one look in StrictMode", async () => {
    const page = install("granted", "granted");
    const { result, unmount } = renderHook(
      () => usePushMessages({ publicKey: key, save: async () => true }),
      { wrapper: StrictMode },
    );
    await settle();
    expect(result.current.status).toBe("off");
    await act(async () => {
      expect(await result.current.subscribe()).toBe(true);
    });
    expect(page.manager.subscribe).toHaveBeenCalledTimes(1);
    unmount();
  });
});
