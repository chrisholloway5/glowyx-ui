import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { type Duty, OnDuty, type OnDutyOwnProps } from "./on-duty.js";

const ana = { id: "a", name: "Ana Silva", phone: "+44 20 7946 0000" };
const duty: Duty = {
  label: "Night desk",
  now: ana,
  until: "2026-05-04T22:00:00Z",
  next: { person: { id: "b", name: "Ben" }, from: "2026-05-04T22:00:00Z" },
};
const view = (props: Partial<OnDutyOwnProps>) => (
  <OnDuty
    duty={duty}
    locale="en-GB"
    timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}
    {...props}
  />
);
const sentence = () => document.querySelector("[data-slot=on-duty-sentence]")?.textContent ?? "";

const until = "2026-05-04T22:00:00Z";
const ben = { id: "b", name: "Ben", phone: "+351 21 000 0000" };
const isAt = (time: string) => void vi.setSystemTime(new Date(time));
/** The hour that this computer's clock shows then. */
const clockOf = (time: string) =>
  new Date(time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function Taken() {
  const [self, setSelf] = useState("x");
  return view({
    duty: { label: "Night desk", now: ana },
    self,
    onStandIn: () => setSelf("a"),
  });
}

describe("OnDuty", () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date("2026-05-04T12:00:00Z") }));
  afterEach(() => void vi.useRealTimers());

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<OnDuty ref={ref} className="opacity-50" duty={duty} />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(view({}))).toContain("Ana Silva");
  });

  it("has no axe violations", async () => {
    vi.useRealTimers();
    render(view({ onStandIn: () => {} }));
    await expectNoA11yViolations(document.body);
  });

  it("says it in a sentence, with a tel: link without blanks", () => {
    render(view({}));
    expect(sentence()).toContain("On duty: Ana Silva, until ");
    expect(sentence()).toContain(", then Ben");
    expect(screen.getByRole("link", { name: "Call Ana Silva" })).toHaveAttribute(
      "href",
      "tel:+442079460000",
    );
  });

  it("turns by itself at the change, without claiming that the next one came", async () => {
    vi.setSystemTime(new Date("2026-05-04T21:40:00Z"));
    render(view({}));
    await act(async () => {});
    expect(screen.getByText("Changes in 20 min")).toBeInTheDocument();
    await passTime(21 * 60_000, 60_000);
    expect(sentence()).toMatch(/^Ben should be on duty since \d\d:00/);
  });

  it("tells both times in another zone", () => {
    render(view({ timeZone: "Asia/Kolkata" }));
    expect(sentence()).toContain("3:30 (");
    expect(sentence()).toContain("your time)");
  });

  it("says when nobody is, when it is you, and when the news is old", () => {
    const { rerender } = render(view({ duty: { ...duty, now: null } }));
    expect(sentence()).toMatch(/^Nobody until \d\d:00$/);
    rerender(view({ self: "a" }));
    expect(sentence()).toContain("You are on duty");
    expect(screen.queryByRole("link")).toBeNull();
    rerender(view({ updatedAt: "2026-05-04T11:56:00Z" }));
    expect(screen.getByText("No news for 4 min")).toBeInTheDocument();
  });

  it("keeps the focus when standing in takes the button away", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const { container } = render(<Taken />);
    await user.click(screen.getByRole("button", { name: /^Stand in for/ }));
    await user.click(screen.getByRole("button", { name: /^Stand in for Ana/ }));
    await waitFor(() => expect(container.firstElementChild).toHaveFocus());
  });

  it("hydrates for a German reader without a mismatch, and then writes as they do", async () => {
    vi.useRealTimers();
    const html = renderToString(<OnDuty duty={duty} now="2026-05-04T12:00:00Z" />);
    expect(html).toContain("10:00 PM");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    onTestFinished(() => container.remove());
    // What is asked without a language comes out German, as in that reader's browser.
    const Original = Intl.DateTimeFormat;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: Intl.DateTimeFormatOptions) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, "DateTimeFormat").mockImplementation(German);
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    // Else its clock would go on in the tests after this one.
    onTestFinished(() => act(() => root?.unmount()));
    await act(async () => {
      root = hydrateRoot(container, <OnDuty duty={duty} now="2026-05-04T12:00:00Z" />, {
        onRecoverableError,
      });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    await act(async () => {});
    expect(container.textContent).not.toMatch(/ [AP]M/);
    vi.restoreAllMocks();
  });

  it("shows the picture, the role, whom they stand in for and where to write", () => {
    const now = {
      ...ana,
      src: "ana.png",
      role: "Nurse",
      standsInFor: "Ben",
      href: "mailto:a@example.com",
    };
    const { container, rerender } = render(view({ duty: { ...duty, now } }));
    expect(screen.getByText("Nurse")).toBeInTheDocument();
    expect(screen.getByText("Stands in for Ben")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Write to Ana Silva" })).toBeInTheDocument();
    rerender(view({ duty: { label: "Night desk", now: ana } }));
    expect(container).not.toHaveTextContent("Stands in");
    expect(screen.queryByRole("link", { name: /^Write/ })).toBeNull();
    expect(sentence()).toBe("On duty: Ana Silva");
  });

  it("takes the end from whatever it is given", () => {
    const next = { person: ben, from: until };
    const { rerender } = render(view({ duty: { label: "Night desk", now: ana, next } }));
    expect(sentence()).toMatch(/^On duty: Ana Silva, until \d\d:00, then Ben$/);
    rerender(view({ duty: { label: "Night desk", now: null, until } }));
    expect(sentence()).toMatch(/^Nobody until \d\d:00$/);
    rerender(
      view({ duty: { label: "Night desk", now: null, until: "2026-05-04T21:00:00Z", next } }),
    );
    // Who comes counts more than when the plan ended.
    expect(sentence()).toBe(`Nobody until ${clockOf(until)}`);
  });

  it("offers each way to reach them, and nothing around it without one", () => {
    const actions = () => document.querySelector("[data-slot=on-duty-actions]");
    const only = (part: object, props: Partial<OnDutyOwnProps> = {}) =>
      view({ duty: { label: "Night desk", now: { id: "c", name: "Cem", ...part } }, ...props });
    const { rerender } = render(only({}));
    expect(actions()).toBeNull();
    rerender(only({ href: "mailto:c@example.com" }));
    expect(actions()).toHaveTextContent(/^Write to Cem$/);
    rerender(only({ href: " java\nscript:alert(1)" }));
    expect(actions()).toBeNull();
    rerender(only({ phone: "+351 21 000 0000" }));
    expect(actions()).toHaveTextContent(/^Call Cem$/);
    rerender(only({}, { onStandIn: () => {} }));
    expect(actions()).toHaveTextContent(/^Stand in for Cem$/);
  });

  it("looks like nobody's time once it is over", async () => {
    isAt("2026-05-04T21:59:30Z");
    const { container } = render(view({}));
    await act(async () => {});
    expect(container).toHaveTextContent("Changes in 1 min");
    expect(container.firstElementChild).toHaveAttribute("data-state", "on");
    await passTime(120_000, 30_000);
    expect(container).not.toHaveTextContent("Changes in");
    expect(container.firstElementChild).toHaveAttribute("data-state", "nobody");
  });

  it("tells whoever styles it where it stands", () => {
    const { container, rerender } = render(view({}));
    const root = container.firstElementChild;
    expect(root).toHaveAttribute("data-state", "on");
    rerender(view({ self: "a" }));
    expect(root).toHaveAttribute("data-state", "you");
    rerender(view({ duty: { ...duty, now: null }, self: "a" }));
    expect(root).toHaveAttribute("data-state", "nobody");
  });

  it("speaks of a change, of old news and of another clock only when there is one", async () => {
    vi.setSystemTime(new Date("2026-05-04T20:55:00Z"));
    const { container } = render(view({ updatedAt: "2026-05-04T20:54:00Z" }));
    await act(async () => {});
    expect(container).toHaveTextContent("Night desk");
    expect(container).not.toHaveTextContent("Changes in");
    expect(container).not.toHaveTextContent("No news");
    expect(container).not.toHaveTextContent("your time");
    // An hour before it.
    await passTime(5 * 60_000, 60_000);
    expect(container).toHaveTextContent("Changes in 60 min");
    expect(container).toHaveTextContent("No news for 6 min");
  });

  it("takes no focus that it was not asked to keep", () => {
    render(view({ self: "a", onStandIn: () => {} }));
    expect(document.body).toHaveFocus();
  });

  it("says a gap before it comes and while it lasts, and calls whoever should be there", async () => {
    isAt("2026-05-04T21:50:00Z");
    render(view({ duty: { ...duty, until, next: { person: ben, from: "2026-05-04T23:00:00Z" } } }));
    expect(sentence()).toMatch(/until \d\d:00, then Ben from \d?\d:00$/);
    await passTime(20 * 60_000, 60_000);
    expect(sentence()).toMatch(/^Nobody until \d?\d:00$/);
    expect(screen.queryByRole("link")).toBeNull();
    await passTime(60 * 60_000, 60_000);
    expect(sentence()).toMatch(/^Ben should be on duty since \d?\d:00$/);
    expect(screen.getByRole("link", { name: "Call Ben" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Call Ana Silva" })).toBeNull();
  });

  it("claims nobody whose time is over", async () => {
    isAt("2026-05-04T22:10:00Z");
    const { rerender } = render(view({ duty: { ...duty, until, next: undefined } }));
    await act(async () => {});
    expect(sentence()).toMatch(/^Ana Silva was on duty until \d\d:00$/);
    rerender(view({ duty: { ...duty, until, next: { person: null, from: until } } }));
    expect(sentence()).toMatch(/^Ana Silva was on duty until \d\d:00$/);
    rerender(view({ self: "b" }));
    expect(sentence()).toMatch(/^You should be on duty since \d\d:00$/);
    expect(screen.queryByRole("link")).toBeNull();
    rerender(view({ duty: { label: "Night desk", now: null, until } }));
    expect(sentence()).toBe("Nobody is on duty");
  });

  it("says that nobody follows", () => {
    render(view({ duty: { ...duty, next: { person: null, from: until } } }));
    expect(sentence()).toMatch(/, then nobody$/);
  });

  it("names the day where the hour alone would be another one", async () => {
    const { rerender } = render(view({ duty: { ...duty, until: "2026-05-07T12:00:00Z" } }));
    await act(async () => {});
    expect(sentence()).toContain("until Thu");
    rerender(view({ duty: { ...duty, until: "2026-05-14T12:00:00Z" } }));
    expect(sentence()).toContain("until 14 May");
  });

  it("calls a number as people write it, and nothing that isn't one", () => {
    const now = { ...ana, phone: "+44 (0)20 7946 0000 ext. 12" };
    const { rerender } = render(view({ duty: { ...duty, now } }));
    expect(screen.getByRole("link")).toHaveAttribute("href", "tel:+442079460000;ext=12");
    rerender(view({ duty: { ...duty, now: { ...ana, phone: "Ask at the desk" } } }));
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keeps the focus when somebody without a telephone takes over", () => {
    const { container, rerender } = render(view({}));
    act(() => screen.getByRole("link", { name: "Call Ana Silva" }).focus());
    rerender(view({ duty: { ...duty, now: { id: "c", name: "Cem" } } }));
    expect(container.firstElementChild).toHaveFocus();
  });

  it("lets go of the focus after a question that was answered with no", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    const props = { duty: { label: "Night desk", now: ana }, onStandIn: () => {} };
    const { rerender } = render(view(props));
    const button = screen.getByRole("button", { name: /^Stand in for/ });
    await user.click(button);
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(button).toHaveFocus());
    await act(async () => button.blur());
    rerender(view({ ...props, self: "a" }));
    expect(document.body).toHaveFocus();
  });
});
