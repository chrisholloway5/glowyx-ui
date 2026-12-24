import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { InlineMessage } from "./inline-message.js";

const slot = (name: string) => document.querySelector(`[data-slot=inline-message-${name}]`);
const message = () => document.querySelector("[data-slot=inline-message]") as HTMLElement;

describe("InlineMessage", () => {
  it("is a span with no role, so that it can stand in a line of text", () => {
    render(<InlineMessage tone="success">Saved</InlineMessage>);
    expect(message().tagName).toBe("SPAN");
    expect(message()).not.toHaveAttribute("role");
    expect(message().textContent).toBe("Saved");
    for (const element of message().querySelectorAll("*")) {
      expect(["SPAN", "svg", "path"]).toContain(element.tagName);
    }
  });

  it.each([
    ["polite", "status"],
    ["assertive", "alert"],
  ] as const)("%s puts a text that comes later into a region that is there", (live, role) => {
    const { rerender } = render(<InlineMessage live={live} />);
    const region = screen.getByRole(role);
    expect(region).toBeEmptyDOMElement();
    expect(region).toHaveAttribute("aria-atomic", "true");
    // Out of the flow, and not hidden: a hidden region says nothing.
    expect(region).toHaveClass("absolute", "size-0");

    rerender(
      <InlineMessage live={live} tone="success">
        Saved
      </InlineMessage>,
    );
    expect(screen.getByRole(role)).toBe(region);
    expect(region).toHaveTextContent("Saved");
    expect(region).not.toHaveClass("absolute");
  });

  it("is empty for every child that draws nothing, with an icon too", () => {
    const { rerender } = render(<InlineMessage tone="error" />);
    for (const nothing of [null, false, undefined, ""]) {
      rerender(<InlineMessage tone="error">{nothing}</InlineMessage>);
      expect(message()).toBeEmptyDOMElement();
    }
    rerender(<InlineMessage tone="error">{0}</InlineMessage>);
    expect(message()).toHaveTextContent("0");
  });

  it.each([
    ["warning", "Almost full", "Warning: Almost full"],
    ["error", "Not saved", "Error: Not saved"],
    ["error", "Error 502 from the server", "Error 502 from the server"],
    ["warning", "warning: low battery", "warning: low battery"],
    ["info", "Draft", "Draft"],
    ["loading", "Saving", "Saving"],
  ] as const)("%s with “%s” reads as “%s”", (tone, text, read) => {
    render(<InlineMessage tone={tone}>{text}</InlineMessage>);
    expect(slot("text")?.textContent).toBe(read);
  });

  it("takes a word of the caller's, and none", () => {
    const { rerender } = render(
      <InlineMessage tone="error" toneLabel="Fehler:">
        Nicht gespeichert
      </InlineMessage>,
    );
    expect(message()).toHaveTextContent("Fehler: Nicht gespeichert");
    rerender(
      <InlineMessage tone="error" toneLabel={null}>
        Nicht gespeichert
      </InlineMessage>,
    );
    expect(message().textContent).toBe("Nicht gespeichert");
  });

  it("keeps the spinner's own status region from speaking", () => {
    render(
      <InlineMessage tone="loading" live="polite">
        Saving
      </InlineMessage>,
    );
    expect(screen.getAllByRole("status")).toEqual([message()]);
    expect(message()).toHaveAccessibleName("");
    expect(slot("icon")).toHaveAttribute("aria-hidden", "true");
    expect(slot("icon")?.querySelector("[data-slot=spinner]")).not.toBeNull();
  });

  it("gives every tone's icon the same box, takes another icon, and none", () => {
    const { rerender } = render(<InlineMessage tone="info">Text</InlineMessage>);
    const box = slot("icon")?.className;
    for (const tone of ["success", "warning", "error", "loading"] as const) {
      rerender(<InlineMessage tone={tone}>Text</InlineMessage>);
      expect(slot("icon")?.className, tone).toBe(box);
    }
    rerender(<InlineMessage icon={<b data-testid="mark" />}>Text</InlineMessage>);
    expect(slot("icon")).toContainElement(screen.getByTestId("mark"));
    rerender(
      <InlineMessage tone="info" icon={null}>
        Text
      </InlineMessage>,
    );
    expect(slot("icon")).toBeNull();
    rerender(<InlineMessage>Text</InlineMessage>);
    expect(slot("icon")).toBeNull();
  });

  it("merges className last, forwards its ref and renders another element", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <InlineMessage ref={ref} render={<p />} className="text-base">
        Text
      </InlineMessage>,
    );
    expect(ref.current?.tagName).toBe("P");
    expect(ref.current).toHaveClass("text-base");
    expect(ref.current).not.toHaveClass("text-[0.8125rem]");
  });

  it("server-renders", () => {
    expect(renderToString(<InlineMessage live="polite" />)).toContain('role="status"');
  });

  it("has no axe violations", async () => {
    render(
      <div>
        {(["default", "info", "success", "warning", "error", "loading"] as const).map((tone) => (
          <InlineMessage key={tone} tone={tone} live="polite">
            The report <a href="/report">is ready</a>
          </InlineMessage>
        ))}
      </div>,
    );
    await expectNoA11yViolations(document.body);
  });
});
