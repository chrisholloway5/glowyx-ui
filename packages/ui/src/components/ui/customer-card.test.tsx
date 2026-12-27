import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  CustomerCard,
  CustomerCardFacts,
  CustomerCardSection,
  type CustomerCardSectionProps,
} from "./customer-card.js";

const said = () => screen.queryAllByRole("status").map((node) => node.textContent);
const heading = () => screen.getByRole("heading", { level: 2 });

function Frame({ section }: { section: boolean }) {
  return (
    <CustomerCard name="Ana Ruiz">
      {section && <CustomerCardSection title="Orders">x</CustomerCardSection>}
    </CustomerCard>
  );
}

function Card({
  name = "Ana Ruiz",
  ...section
}: { name?: string } & Partial<CustomerCardSectionProps>) {
  return (
    <CustomerCard name={name} locale="en-US">
      <CustomerCardSection title="Open cases" {...section}>
        {section.children ?? <a href="/c/1">Late parcel</a>}
      </CustomerCardSection>
    </CustomerCard>
  );
}

function Facts() {
  const [gone, setGone] = useState(false);
  return (
    <CustomerCard name="Ana">
      <button type="button" onClick={() => setGone(true)}>
        hide
      </button>
      <CustomerCardFacts
        items={
          gone
            ? []
            : [
                { label: "Email", value: "ana@example.com", copy: "ana@example.com" },
                { label: "Plan", value: "Pro" },
              ]
        }
      />
    </CustomerCard>
  );
}

describe("CustomerCard", () => {
  it("is an article named by the customer, with a warning line on top", () => {
    render(
      <CustomerCard name="Ana Ruiz" notice="Payment overdue" detail="Nordwind, Pro" href="/a">
        x
      </CustomerCard>,
    );
    const card = screen.getByRole("article", { name: "Ana Ruiz" });
    expect(within(card).getByText("Payment overdue").textContent).toBe("Warning: Payment overdue");
    expect(card.querySelector("[data-slot=customer-card-notice]")).toHaveAttribute(
      "data-tone",
      "warning",
    );
    expect(card.firstElementChild).toHaveAttribute("data-slot", "customer-card-notice");
    expect(screen.getByRole("link", { name: "Ana Ruiz" })).toHaveAttribute("href", "/a");
    expect(card).toHaveTextContent("Nordwind, Pro");
    expect(card).toHaveAttribute("data-size", "md");
  });

  it("drops an address that runs a script, and draws no empty warning", () => {
    const address = "javascript:alert(1)";
    const { container } = render(<CustomerCard name="Ana" href={address} notice="" size="sm" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.querySelector("[data-slot=customer-card-notice]")).toBeNull();
    expect(container.firstElementChild).toHaveAttribute("data-size", "sm");
  });

  it("says who is unknown, with room for an action", () => {
    render(
      <CustomerCard name="+49 30 1234" unknown labels={{ unknown: "Nicht in den Kunden" }}>
        <button type="button">Add as customer</button>
      </CustomerCard>,
    );
    expect(screen.getByRole("article")).toHaveTextContent("Nicht in den Kunden");
    expect(screen.getByRole("button", { name: "Add as customer" })).toBeInTheDocument();
  });

  it("says a warning that comes while the same customer is read, and no other", async () => {
    const view = render(<CustomerCard name="Ana" />);
    view.rerender(<CustomerCard name="Ana" notice="Payment overdue" />);
    await waitFor(() => expect(said()).toContain("Payment overdue"));
    view.rerender(<CustomerCard name="Ben" notice="Blocked" />);
    await act(() => new Promise((done) => setTimeout(done, 800)));
    expect(said()).not.toContain("Blocked");
  });

  it("says a new warning of the customer who is read now, once, and only words", async () => {
    const view = render(<CustomerCard name="Ana" />);
    view.rerender(<CustomerCard name="Ben" notice="Blocked" />);
    view.rerender(<CustomerCard name="Ben" notice="Paid late" />);
    await waitFor(() => expect(said()).toContain("Paid late"));
    const region = screen.getAllByRole("status")[0] as HTMLElement;
    const wrote = vi.fn();
    new MutationObserver(wrote).observe(region, { childList: true });
    view.rerender(<CustomerCard name="Ben" notice="Paid late" tone="info" />);
    view.rerender(<CustomerCard name="Ben" notice={<em>Bold</em>} />);
    await act(() => new Promise((done) => setTimeout(done, 800)));
    expect(said()).not.toContain("[object Object]");
    expect(wrote).not.toHaveBeenCalled();
  });

  it("has an icon and a word for each tone, and no line where there is none", () => {
    const view = render(<CustomerCard name="Ana" notice="x" tone="brand" />);
    for (const [tone, word] of [
      ["brand", "Note:"],
      ["default", "Note:"],
      ["success", "Good:"],
      ["info", "Note:"],
    ] as const) {
      view.rerender(<CustomerCard name="Ana" notice="x" tone={tone} />);
      expect(view.container.querySelector("[data-slot=customer-card-notice]")).toHaveTextContent(
        word,
      );
    }
    for (const notice of [undefined, null, false]) {
      view.rerender(<CustomerCard name="Ana" notice={notice} />);
      expect(view.container.querySelector("[data-slot=customer-card-notice]")).toBeNull();
    }
  });

  it("draws the icon of its tone", () => {
    const view = render(<CustomerCard name="Ana" notice="x" tone="error" />);
    const icon = () => view.container.querySelector("svg")?.getAttribute("class");
    const error = icon();
    view.rerender(<CustomerCard name="Ana" notice="x" />);
    expect(icon()).not.toBe(error);
  });

  it("leaves a title of capitals as it is", () => {
    render(
      <CustomerCard name="Ana">
        <CustomerCardSection title="API keys" count={2}>
          x
        </CustomerCardSection>
      </CustomerCard>,
    );
    expect(screen.getByRole("button", { name: "2 API keys" })).toBeInTheDocument();
  });

  it("names a section's heading with its count, and folds it", async () => {
    const changed = vi.fn();
    render(<Card count={3} href="/cases" onOpenChange={changed} />);
    const toggle = screen.getByRole("button", { name: "3 Open cases" });
    expect(screen.getByRole("heading", { level: 3 })).toContainElement(toggle);
    expect(screen.getByRole("link", { name: "View all open cases" })).toHaveAttribute(
      "href",
      "/cases",
    );
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(changed).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("link", { name: "Late parcel", hidden: true })).not.toBeVisible();
    await userEvent.click(toggle);
    expect(changed).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("link", { name: "Late parcel" })).toBeVisible();
  });

  it("starts folded, or does what it is told", async () => {
    const view = render(<Card defaultOpen={false} />);
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "false");
    view.unmount();
    render(<Card open />);
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true");
  });

  it("writes the count in the reader's language", () => {
    render(
      <CustomerCard name="Ana" locale="de-DE">
        <CustomerCardSection title="Orders" count={1200}>
          x
        </CustomerCardSection>
      </CustomerCard>,
    );
    expect(screen.getByRole("button", { name: "1.200 Orders" })).toHaveTextContent("1.200 Orders");
  });

  it("shows loading, failed and empty parts, each by itself", () => {
    render(
      <CustomerCard name="Ana">
        <CustomerCardSection title="Orders" status="loading" count={4} />
        <CustomerCardSection title="Cases" status="error" count={2} />
        <CustomerCardSection title="Notes" emptyText="No notes yet">
          {false}
        </CustomerCardSection>
        <CustomerCardSection title="Calls" count={0}>
          <p>never</p>
        </CustomerCardSection>
      </CustomerCard>,
    );
    expect(screen.getByText("Loading orders")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Orders" })).toBeInTheDocument();
    expect(screen.getByText("Cases could not be loaded")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cases" })).toBeInTheDocument();
    expect(screen.getByText("No notes yet")).toBeInTheDocument();
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(screen.queryByText("never")).toBeNull();
    // Without a way to try again there is no button that would do nothing.
    expect(screen.queryByRole("button", { name: /Try again/ })).toBeNull();
  });

  it("says when a part fails and when it is there after all", async () => {
    const view = render(<Card status="loading" />);
    view.rerender(<Card status="error" />);
    await waitFor(() => expect(said()).toContain("Open cases could not be loaded"));
    view.rerender(<Card status="ready" />);
    await waitFor(() => expect(said()).toContain("Open cases loaded"));
  });

  it("offers Try again once for two presses, and says a refusal once", async () => {
    let refuse!: (error?: unknown) => void;
    const onRetry = vi.fn(
      () =>
        new Promise<void>((_, no) => {
          refuse = no;
        }),
    );
    render(<Card status="error" onRetry={onRetry} />);
    const again = screen.getByRole("button", { name: "Try again: open cases" });
    await userEvent.click(again);
    await userEvent.click(again);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(again).toHaveAttribute("aria-busy", "true");
    await act(async () => refuse());
    expect(screen.getByText("That didn't work.")).toBeVisible();
    await waitFor(() => expect(said()).toContain("That didn't work."));
    expect(said().filter((text) => text === "That didn't work.")).toHaveLength(1);
  });

  it("says the reason of a refusal", async () => {
    render(
      <Card status="error" onRetry={() => Promise.reject(new Error("The server is away."))} />,
    );
    await userEvent.click(screen.getByRole("button", { name: /Try again/ }));
    expect(await screen.findByText("The server is away.", { selector: "p" })).toBeVisible();
  });

  it("drops the parts of the customer before when another one comes", async () => {
    let refuse!: (error: Error) => void;
    const slow = () =>
      new Promise<void>((_, no) => {
        refuse = no;
      });
    const view = render(<Card status="error" onRetry={slow} defaultOpen />);
    await userEvent.click(screen.getByRole("button", { name: /Try again/ }));
    view.rerender(<Card name="Ben Ode" status="error" onRetry={slow} />);
    expect(screen.getByRole("button", { name: /Try again/ })).not.toHaveAttribute("aria-busy");
    await act(async () => refuse(new Error("Late.")));
    expect(screen.queryByText("Late.")).toBeNull();
  });

  it("tells two customers of one name apart by their id", async () => {
    const card = (id: string) => (
      <CustomerCard name="Ana" customerId={id}>
        <CustomerCardSection title="Orders">x</CustomerCardSection>
      </CustomerCard>
    );
    const view = render(card("1"));
    await userEvent.click(screen.getByRole("button", { name: "Orders" }));
    view.rerender(card("2"));
    expect(screen.getByRole("button", { name: "Orders" })).toHaveAttribute("aria-expanded", "true");
  });

  it("keeps the focus in the card when a failed part is put right by somebody else", async () => {
    const view = render(<Card status="error" onRetry={() => {}} />);
    screen.getByRole("button", { name: /Try again/ }).focus();
    view.rerender(<Card status="ready" onRetry={() => {}} />);
    expect(screen.getByRole("button", { name: "Open cases" })).toHaveFocus();
  });

  it("keeps the focus when another customer comes, on the name", () => {
    const view = render(<Card />);
    screen.getByRole("link", { name: "Late parcel" }).focus();
    view.rerender(<Card name="Ben Ode" />);
    expect(heading()).toHaveFocus();
  });

  it("keeps the focus when a row or a section goes", () => {
    const view = render(
      <Card>
        <a href="/x">Gone soon</a>
      </Card>,
    );
    screen.getByRole("link", { name: "Gone soon" }).focus();
    view.rerender(
      <Card>
        <p>Nothing</p>
      </Card>,
    );
    expect(screen.getByRole("button", { name: "Open cases" })).toHaveFocus();
    view.unmount();
    const second = render(<Frame section />);
    screen.getByRole("button", { name: "Orders" }).focus();
    second.rerender(<Frame section={false} />);
    expect(heading()).toHaveFocus();
  });

  it("leaves a focus that is elsewhere", () => {
    const view = render(
      <>
        <button type="button">Outside</button>
        <Card />
      </>,
    );
    screen.getByRole("link", { name: "Late parcel" }).focus();
    screen.getByRole("button", { name: "Outside" }).focus();
    view.rerender(
      <>
        <button type="button">Outside</button>
        <Card name="Ben" />
      </>,
    );
    expect(screen.getByRole("button", { name: "Outside" })).toHaveFocus();
  });

  it("copies a fact, and keeps the focus when the fact goes", async () => {
    const user = userEvent.setup();
    render(<Facts />);
    expect(screen.getAllByRole("button", { name: /Copy/ })).toHaveLength(1);
    const copy = screen.getByRole("button", { name: "Copy email" });
    await user.click(copy);
    expect(await navigator.clipboard.readText()).toBe("ana@example.com");
    act(() => copy.focus());
    act(() => screen.getByRole("button", { name: "hide" }).click());
    expect(heading()).toHaveFocus();
  });

  it("speaks another language", () => {
    render(
      <CustomerCard
        name="Ana"
        notice="Zahlung offen"
        tone="error"
        labels={{ notice: () => "Achtung:" }}
      >
        <CustomerCardSection title="Fälle" status="error" />
      </CustomerCard>,
    );
    expect(screen.getByRole("article")).toHaveTextContent("Achtung: Zahlung offen");
  });

  it("keeps the app's own handlers, role and name", async () => {
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <CustomerCard name="Ana" onFocus={onFocus} aria-label="Caller">
        <CustomerCardFacts
          items={[{ label: "Plan", value: "Pro" }]}
          onKeyDown={onKeyDown}
          aria-label="Facts"
        />
        <CustomerCardSection title="Orders" onFocus={onFocus} aria-label="Orders part">
          x
        </CustomerCardSection>
      </CustomerCard>,
    );
    await userEvent.tab();
    await userEvent.keyboard("a");
    expect(onFocus).toHaveBeenCalled();
    expect(screen.getByRole("article")).toHaveAttribute("aria-label", "Caller");
    expect(screen.getByRole("region", { name: "Orders part" })).toBeInTheDocument();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(<CustomerCard name="Ana" ref={ref} className="opacity-50" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<CustomerCard name="Ana" />)).toContain("Ana");
  });

  it("has no axe violations", async () => {
    render(<Card count={2} href="/x" />);
    await expectNoA11yViolations(document.body);
  });
});

describe("CustomerCardSection, with a list of its own", () => {
  it("says that there is nothing for an empty list", () => {
    const orders: string[] = [];
    render(
      <CustomerCard name="Ana Ruiz">
        <CustomerCardSection title="Orders" emptyText="No orders yet">
          {orders.map((order) => (
            <p key={order}>{order}</p>
          ))}
        </CustomerCardSection>
      </CustomerCard>,
    );
    expect(screen.getByText("No orders yet")).toBeInTheDocument();
  });

  it("doesn't show an older refusal once it fails anew", async () => {
    let fail = true;
    const section = (status: "error" | "loading") => (
      <CustomerCard name="Ana Ruiz">
        <CustomerCardSection
          title="Orders"
          status={status}
          onRetry={() => (fail ? Promise.reject(new Error("Locked.")) : undefined)}
        />
      </CustomerCard>
    );
    const view = render(section("error"));
    await userEvent.click(screen.getByRole("button", { name: /Try again/ }));
    expect(await screen.findByText("Locked.", { selector: "p" })).toBeInTheDocument();
    view.rerender(section("loading"));
    view.rerender(section("error"));
    expect(screen.queryByText("Locked.", { selector: "p" })).toBeNull();
    fail = false;
  });
});
