import { render } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { DocumentStateIcon } from "./document-state-icon.js";

const states = ["draft", "review", "signed", "published", "archived"] as const;
const slot = (name: string) => `[data-slot=document-state-icon${name}]`;
const icon = () => document.querySelector(slot("")) as SVGSVGElement;

/** What shows besides the page, but for where it is only cut out of it. */
const marks = () =>
  ["eye", "ink", "globe", "tray"].filter((name) =>
    Array.from(icon().querySelectorAll(slot(`-${name}`))).some(
      (mark) => !mark.closest("mask") && !mark.classList.contains("opacity-0"),
    ),
  );
const dashed = () =>
  icon().querySelector(slot("-outline"))?.classList.contains("[stroke-dasharray:4px_6px]");

const drawings = {
  draft: [[], true],
  review: [["eye"], false],
  signed: [["ink"], false],
  published: [["globe"], false],
  archived: [["tray"], false],
};

/** What a server wrote is put into the page by hand, so nobody else takes it away. */
afterEach(() => {
  document.body.innerHTML = "";
});

describe("DocumentStateIcon", () => {
  it("has a drawing of its own for each state", () => {
    const { rerender } = render(<DocumentStateIcon />);
    expect(icon()).toHaveAttribute("data-state", "draft");
    for (const state of [...states].reverse()) {
      rerender(<DocumentStateIcon state={state} />);
      expect(icon()).toHaveAttribute("data-state", state);
      expect([marks(), dashed()], state).toEqual(drawings[state]);
    }
  });

  it("draws every state on the server as it is, with nothing that plays", () => {
    for (const state of states) {
      document.body.innerHTML = renderToString(<DocumentStateIcon state={state} />);
      expect(icon()).toHaveAttribute("data-state", state);
      expect([marks(), dashed()], state).toEqual(drawings[state]);
      expect(icon().outerHTML).not.toMatch(/animat/);
    }
  });

  it("cuts out of the page only what lies over it", () => {
    const { rerender } = render(<DocumentStateIcon />);
    for (const state of states) {
      rerender(<DocumentStateIcon state={state} />);
      const cut = Array.from(icon().querySelectorAll("mask [data-slot]"))
        .filter((mark) => !mark.classList.contains("opacity-0"))
        .map((mark) => mark.getAttribute("data-slot")?.replace("document-state-icon-", ""));
      expect(cut, state).toEqual(state === "signed" ? [] : drawings[state][0]);
    }
  });

  it("keeps its elements from state to state, so that CSS can move them", () => {
    const { rerender } = render(<DocumentStateIcon />);
    const before = Array.from(icon().querySelectorAll("*"));
    for (const state of states) {
      rerender(<DocumentStateIcon state={state} />);
      expect(Array.from(icon().querySelectorAll("*"))).toEqual(before);
    }
  });

  it("takes a state it doesn't know as a draft", () => {
    for (const state of ["expired", "toString", null] as never[]) {
      render(<DocumentStateIcon state={state} />);
      expect(icon()).toHaveAttribute("data-state", "draft");
      document.body.innerHTML = "";
    }
  });

  it("is hidden beside a text and named where it stands alone", () => {
    const { rerender } = render(<DocumentStateIcon state="signed" />);
    expect(icon()).toHaveAttribute("aria-hidden", "true");
    rerender(<DocumentStateIcon state="signed" label="Signed" />);
    expect(icon()).toHaveAttribute("aria-label", "Signed");
    expect(icon()).toHaveAttribute("role", "img");
  });

  it("hands its ref, its size and other attributes to the svg", () => {
    const ref = createRef<SVGSVGElement>();
    render(<DocumentStateIcon ref={ref} size={32} weight="bold" className="text-info" id="page" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("width", "2rem");
    expect(icon()).toHaveAttribute("stroke-width", "2.5");
    expect(icon()).toHaveAttribute("id", "page");
    expect(icon()).toHaveClass("text-info");
    // It is neither on nor off.
    expect(icon()).not.toHaveAttribute("data-on");
    expect(icon()).not.toHaveAttribute("data-off");
  });
});
