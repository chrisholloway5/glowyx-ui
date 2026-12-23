import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  type AccordionProps,
  AccordionTrigger,
  type AccordionTriggerProps,
} from "./accordion.js";

const free = "The free plan covers one project.";
const cancel = "You keep access until the end of the billing period.";
const refunds = "Ask within 14 days and we refund the payment in full.";

function Example({
  firstTrigger,
  ...props
}: Partial<AccordionProps> & { firstTrigger?: Partial<AccordionTriggerProps> }) {
  return (
    <Accordion {...props}>
      <AccordionItem value="free">
        <AccordionTrigger {...firstTrigger}>Is there a free plan?</AccordionTrigger>
        <AccordionContent>{free}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="cancel">
        <AccordionTrigger>Can I cancel at any time?</AccordionTrigger>
        <AccordionContent>{cancel}</AccordionContent>
      </AccordionItem>
      <AccordionItem value="refunds">
        <AccordionTrigger>How do refunds work?</AccordionTrigger>
        <AccordionContent>{refunds}</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

// The type checker is what tests this: see "keeps the type of its values".
type Step = "address" | "payment";
function Steps() {
  const [steps, setSteps] = useState<Step[]>(["address"]);
  const ref = createRef<HTMLDivElement>();
  return (
    <>
      <Accordion ref={ref} multiple value={steps} onValueChange={setSteps} />
      <Accordion value={steps} onValueChange={(value) => setSteps(value)} />
      <Accordion defaultValue={["address"]} onValueChange={setSteps} />
      <Accordion defaultValue={[1]} onValueChange={(value) => value[0]?.toFixed()} />
      {/* A start value does not narrow the type to itself. */}
      <Accordion defaultValue={["address"]} onValueChange={(value) => value[0] === "payment"} />
      <Accordion onValueChange={(value: string[]) => value} />
      <Accordion />
      {/* @ts-expect-error with no value to go by, the type is unknown */}
      <Accordion onValueChange={(value) => value[0]?.toUpperCase()} />
      {/* @ts-expect-error a step is "address" or "payment" */}
      <Accordion<Step> value={["shipping"]} />
      {/* @ts-expect-error the values are steps, not numbers */}
      <Accordion value={steps} onValueChange={(value) => value[0]?.toFixed()} />
    </>
  );
}

const trigger = (name: string) => screen.getByRole("button", { name });

describe("Accordion", () => {
  it("opens and closes a section from its trigger", async () => {
    render(<Example />);
    await userEvent.click(trigger("Is there a free plan?"));
    expect(trigger("Is there a free plan?")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: "Is there a free plan?" })).toHaveTextContent(free);
    expect(screen.getByText(free)).toBeVisible();
    await userEvent.click(trigger("Is there a free plan?"));
    expect(trigger("Is there a free plan?")).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(free)).not.toBeVisible();
  });

  it("opens one section at a time unless multiple", async () => {
    render(<Example />);
    await userEvent.click(trigger("Is there a free plan?"));
    await userEvent.click(trigger("Can I cancel at any time?"));
    expect(trigger("Can I cancel at any time?")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Is there a free plan?")).toHaveAttribute("aria-expanded", "false");
    cleanup();
    render(<Example multiple />);
    await userEvent.click(trigger("Is there a free plan?"));
    await userEvent.click(trigger("Can I cancel at any time?"));
    expect(trigger("Can I cancel at any time?")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Is there a free plan?")).toHaveAttribute("aria-expanded", "true");
  });

  it("keeps closed panels in the page, hidden until found", () => {
    render(<Example />);
    const answer = screen.getByText(refunds);
    const panel = answer.closest("[data-slot=accordion-content]");
    expect(panel).toHaveAttribute("hidden", "until-found");
    expect(answer).not.toBeVisible();
    cleanup();
    render(<Example hiddenUntilFound={false} />);
    expect(screen.queryByText(refunds)).toBeNull();
  });

  it("names a section as a region only while it is open", async () => {
    render(<Example />);
    expect(screen.queryAllByRole("region", { hidden: true })).toEqual([]);
    const panel = screen.getByText(free).closest("[data-slot=accordion-content]");
    expect(panel).not.toHaveAttribute("aria-labelledby");
    await userEvent.click(trigger("Is there a free plan?"));
    expect(screen.getAllByRole("region", { hidden: true })).toEqual([panel]);
    expect(panel).toHaveAccessibleName("Is there a free plan?");
    await userEvent.click(trigger("Is there a free plan?"));
    expect(panel).toBeInTheDocument();
    expect(screen.queryAllByRole("region", { hidden: true })).toEqual([]);
  });

  it("draws a panel as the caller's render says, open and closed", async () => {
    const ref = createRef<HTMLDivElement>();
    const own = createRef<HTMLElement>();
    render(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger>A</AccordionTrigger>
          <AccordionContent ref={ref} render={<section ref={own} className="mine" />}>
            One
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>B</AccordionTrigger>
          <AccordionContent
            render={(props, state) => <article {...props} data-state={String(state.open)} />}
          >
            Two
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="c">
          <AccordionTrigger>C</AccordionTrigger>
          <AccordionContent role="group">Three</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const panel = (text: string) => screen.getByText(text).parentElement;
    expect(panel("One")?.localName).toBe("section");
    expect(panel("One")).toHaveClass("mine", "text-sm");
    expect(ref.current).toBe(panel("One"));
    expect(own.current).toBe(panel("One"));
    expect(panel("Two")?.localName).toBe("article");
    expect(panel("Two")).toHaveAttribute("data-state", "false");
    // A role of the caller's own stays.
    expect(panel("Three")).toHaveAttribute("role", "group");
    expect(screen.queryAllByRole("region", { hidden: true })).toEqual([]);
    const two = panel("Two");
    await userEvent.click(trigger("B"));
    expect(panel("Two")).toBe(two);
    expect(two).toHaveAttribute("data-state", "true");
    expect(screen.getByRole("region", { name: "B" })).toBe(two);
    await userEvent.click(trigger("A"));
    expect(screen.getByRole("region", { name: "A" })).toBe(panel("One"));
  });

  it("wraps each trigger in a heading at headingLevel", () => {
    render(<Example />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
    cleanup();
    render(<Example firstTrigger={{ headingLevel: 2 }} />);
    expect(screen.getByRole("heading", { level: 2, name: "Is there a free plan?" })).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
  });

  it("works controlled", async () => {
    const onValueChange = vi.fn();
    render(<Example value={["free"]} onValueChange={onValueChange} />);
    await userEvent.click(trigger("Can I cancel at any time?"));
    expect(onValueChange.mock.calls[0]?.[0]).toEqual(["cancel"]);
    expect(trigger("Is there a free plan?")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Can I cancel at any time?")).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps the type of its values", () => {
    const { container } = render(<Steps />);
    expect(container.querySelectorAll("[data-slot=accordion]")).toHaveLength(10);
    const props: AccordionProps<Step> = { onValueChange: (value: Step[]) => value };
    expect(props).toBeDefined();
  });

  it("turns its chevron when open", async () => {
    render(<Example />);
    const button = trigger("Is there a free plan?");
    const chevron = button.querySelector("svg");
    expect(chevron).toHaveClass("lucide-chevron-down");
    expect(chevron).toHaveAttribute("aria-hidden", "true");
    expect(button).not.toHaveAttribute("data-panel-open");
    expect(button.className).toContain("data-panel-open:[&>svg]:rotate-180");
    await userEvent.click(button);
    expect(button).toHaveAttribute("data-panel-open");
  });

  it("merges className last and forwards ref", () => {
    const rootRef = createRef<HTMLDivElement>();
    const triggerRef = createRef<HTMLButtonElement>();
    render(
      <Accordion ref={rootRef} className="flex-row">
        <AccordionItem value="a" className="border-t">
          <AccordionTrigger ref={triggerRef} className="py-8">
            A
          </AccordionTrigger>
          <AccordionContent className="text-lg">Panel</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    expect(rootRef.current).toBeInstanceOf(HTMLDivElement);
    expect(rootRef.current).toHaveClass("flex-row");
    expect(rootRef.current).not.toHaveClass("flex-col");
    expect(triggerRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(triggerRef.current).toHaveClass("py-8");
    expect(triggerRef.current).not.toHaveClass("py-4");
    expect(screen.getByText("Panel").closest("[data-slot=accordion-content]")).toHaveClass(
      holdHiddenInputs,
      "text-lg",
    );
    expect(document.querySelector("[data-slot=accordion-item]")).toHaveClass("border-t");
  });

  it("puts data-slot on every part", () => {
    const { container } = render(<Example defaultValue={["free"]} />);
    const item = [
      "accordion-item",
      "accordion-header",
      "accordion-trigger",
      "accordion-icon",
      "accordion-content",
      "accordion-body",
    ];
    expect(
      [...container.querySelectorAll("[data-slot]")].map((el) => el.getAttribute("data-slot")),
    ).toEqual(["accordion", ...item, ...item, ...item]);
  });

  it("server-renders without touching window", () => {
    const html = renderToString(<Example defaultValue={["free"]} />);
    expect(html).toContain(free);
    expect(html).toContain(cancel);
    expect(html).toContain(refunds);
  });

  it("has no axe violations, closed and open", async () => {
    render(<Example />);
    await expectNoA11yViolations(document.body);
    await userEvent.click(trigger("Is there a free plan?"));
    await expectNoA11yViolations(document.body);
  });
});
