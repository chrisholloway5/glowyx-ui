import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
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

function Taken() {
  const [self, setSelf] = useState("x");
  return view({ self, onStandIn: () => setSelf("a") });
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
    await act(async () => {
      hydrateRoot(container, <OnDuty duty={duty} now="2026-05-04T12:00:00Z" />, {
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

  it("takes no focus that it was not asked to keep", () => {
    render(view({ self: "a", onStandIn: () => {} }));
    expect(document.body).toHaveFocus();
  });
});
