// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  installObserverMocks,
  resetObserverMocks,
} from "../../../../../packages/ui/test/observers";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterApp } from "./site-footer-app";
import * as data from "./site-footer-app-data";
import type { ServiceCheck, ServiceState } from "./site-footer-app-parts";

afterEach(cleanup);

const { labels } = data;

testSectionContract(SiteFooterApp, {
  landmark: "contentinfo",
  level: 0,
  looks: [{ state: "broken" }, { state: "working", theme: "dark" }, { region: "" }],
  // The links stay: a footer without anything is one to leave out.
  optional: { statusHref: null, version: "", region: "", theme: null },
  data,
});

const link = () => screen.getAllByRole("link")[0];
const radio = (name: string) => screen.getByRole("radio", { name });

describe("the state of the service", () => {
  let seen: (isSeen: boolean) => void = () => {};
  let hidden = false;
  const hide = (next: boolean) => {
    hidden = next;
    document.dispatchEvent(new Event("visibilitychange"));
  };
  beforeEach(() => {
    vi.useFakeTimers();
    hidden = false;
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() =>
      hidden ? "hidden" : "visible",
    );
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(report: IntersectionObserverCallback) {
          seen = (isIntersecting) =>
            report(
              [{ isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 } as never],
              this as never,
            );
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it("is asked for once the row is seen, and then every five minutes", async () => {
    const onCheck = vi.fn<ServiceCheck>(async () => "working");
    render(<SiteFooterApp onCheck={onCheck} />);
    await wait(1000);
    expect(link()).toHaveTextContent(labels.states.asking);
    expect(onCheck).not.toHaveBeenCalled();
    act(() => seen(true));
    await wait(10);
    expect(onCheck).toHaveBeenCalledTimes(1);
    expect(link()).toHaveTextContent(labels.states.working);
    await wait(299_000);
    expect(onCheck).toHaveBeenCalledTimes(1);
    await wait(2000);
    expect(onCheck).toHaveBeenCalledTimes(2);
  });

  it("isn't asked for in a hidden tab", async () => {
    const onCheck = vi.fn<ServiceCheck>(async () => "working");
    render(<SiteFooterApp onCheck={onCheck} checkEvery={60} />);
    act(() => seen(true));
    await wait(10);
    act(() => hide(true));
    await wait(600_000);
    expect(onCheck).toHaveBeenCalledTimes(1);
    act(() => hide(false));
    await wait(10);
    expect(onCheck).toHaveBeenCalledTimes(2);
  });

  it("is unknown when nobody answers, and never still the last one", async () => {
    const onCheck = vi
      .fn<ServiceCheck>()
      .mockResolvedValueOnce("working")
      .mockRejectedValueOnce(new Error("offline"))
      .mockImplementationOnce(() => new Promise(() => {}))
      .mockResolvedValue("on fire" as ServiceState);
    render(<SiteFooterApp state="working" onCheck={onCheck} checkEvery={60} />);
    act(() => seen(true));
    await wait(10);
    expect(link()).toHaveTextContent(labels.states.working);
    await wait(60_000);
    expect(link()).toHaveTextContent(labels.states.unknown);
    await wait(60_000);
    await wait(11_000);
    expect(link()).toHaveTextContent(labels.states.unknown);
    expect(onCheck.mock.calls[2]?.[0].signal.aborted).toBe(true);
    await wait(60_000);
    expect(onCheck).toHaveBeenCalledTimes(4);
    expect(link()).toHaveTextContent(labels.states.unknown);
  });

  it("is said aloud only when something breaks", async () => {
    const onCheck = vi.fn<ServiceCheck>().mockResolvedValueOnce("slow").mockResolvedValue("broken");
    render(<SiteFooterApp onCheck={onCheck} checkEvery={60} />);
    act(() => seen(true));
    await wait(10);
    expect(link()).toHaveTextContent(labels.states.slow);
    // The second one belongs to the button that copies.
    const aloud = () => screen.getAllByRole("status")[0];
    expect(aloud()).toBeEmptyDOMElement();
    await wait(60_000);
    expect(aloud()).toHaveTextContent(labels.states.broken);
  });
});

describe("the theme", () => {
  it("marks none before it is known, and then the right one", () => {
    installObserverMocks();
    const sent = document.createElement("div");
    sent.innerHTML = renderToString(<SiteFooterApp theme="dark" />);
    expect(sent.querySelectorAll('[role=radio][aria-checked="true"]')).toHaveLength(0);
    const { rerender } = render(<SiteFooterApp theme={undefined} />);
    for (const one of screen.getAllByRole("radio")) expect(one).not.toBeChecked();
    rerender(<SiteFooterApp theme="dark" />);
    expect(radio(labels.dark)).toBeChecked();
    resetObserverMocks();
  });

  it("is handed to the app", async () => {
    installObserverMocks();
    const onThemeChange = vi.fn();
    render(<SiteFooterApp theme="dark" onThemeChange={onThemeChange} />);
    await userEvent.setup().click(radio(labels.system));
    expect(onThemeChange.mock.calls).toEqual([["system"]]);
    // It is the app that decides.
    expect(radio(labels.dark)).toBeChecked();
    resetObserverMocks();
  });
});

it("never calls the region a version", () => {
  installObserverMocks();
  render(<SiteFooterApp version="" />);
  expect(screen.getByRole("button", { name: "Region eu-west" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Version/ })).toBeNull();
  resetObserverMocks();
});

it("leaves the links out when there are none", () => {
  installObserverMocks();
  render(<SiteFooterApp links={[]} />);
  expect(screen.queryByRole("navigation")).toBeNull();
  resetObserverMocks();
});

it("copies version, region and browser together", async () => {
  installObserverMocks();
  const user = userEvent.setup();
  render(<SiteFooterApp />);
  await user.click(screen.getByRole("button", { name: labels.copy }));
  expect(await navigator.clipboard.readText()).toBe(
    `Version: 4.12.0\nRegion: eu-west\nBrowser: ${navigator.userAgent}`,
  );
  resetObserverMocks();
});
