import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { List, ListItem } from "./list.js";

const list = () => screen.getAllByRole("list")[0] as HTMLElement;
const items = () => screen.getAllByRole("listitem");
const mark = (item: HTMLElement | undefined) => item?.querySelector("[data-slot=list-marker]");

describe("List", () => {
  it("is a ul with the role that Safari would take from it, and the caller's classes last", () => {
    const ref = createRef<HTMLElement>();
    const itemRef = createRef<HTMLElement>();
    render(
      <List ref={ref} className="gap-y-4" id="packing">
        <ListItem ref={itemRef} className="font-medium">
          Passport
        </ListItem>
      </List>,
    );
    expect(list()).toBe(ref.current);
    expect(list().tagName).toBe("UL");
    expect(list()).toHaveAttribute("role", "list");
    expect(list()).toHaveAttribute("id", "packing");
    expect(list()).toHaveAttribute("data-marker", "disc");
    expect(list()).toHaveClass("list-none", "gap-y-4");
    expect(list()).not.toHaveClass("gap-y-[0.5em]");
    expect(items()[0]).toBe(itemRef.current);
    expect(items()[0]).toHaveClass("font-medium");
    expect(items()[0]).toHaveTextContent(/^Passport$/);
  });

  it.each([
    ["number", "1"],
    ["letter", "a"],
    ["roman", "i"],
  ] as const)("is an ol with start and reversed for %s", (marker, type) => {
    render(
      <List marker={marker} start={9} reversed>
        <ListItem>Ninth</ListItem>
        <ListItem value={4}>Fourth</ListItem>
      </List>,
    );
    expect(list().tagName).toBe("OL");
    expect(list()).toHaveAttribute("type", type);
    expect(list()).toHaveAttribute("start", "9");
    expect(list()).toHaveAttribute("reversed");
    // The browser's own marks keep the role.
    expect(list()).not.toHaveAttribute("role");
    expect(items()[0]).not.toHaveAttribute("value");
    expect(items()[1]).toHaveAttribute("value", "4");
    expect(mark(items()[0])).toBeNull();
  });

  it("tells the numbers in its column of a value too, which Chrome doesn't by itself", () => {
    render(
      <List marker="number">
        <ListItem value={1204} style={{ color: "red" }}>
          Big
        </ListItem>
        <ListItem>Next</ListItem>
      </List>,
    );
    expect(items()[0]?.getAttribute("style")).toContain("counter-set: list-item 1204");
    expect(items()[0]?.style.color).toBe("red");
    expect(items()[1]).not.toHaveAttribute("style");
  });

  it("keeps start, reversed and value from a list that doesn't count", () => {
    render(
      <List start={3} reversed>
        <ListItem value={4}>Bread</ListItem>
      </List>,
    );
    expect(list()).not.toHaveAttribute("start");
    expect(list()).not.toHaveAttribute("reversed");
    expect(items()[0]).not.toHaveAttribute("value");
  });

  it("says yes and no for checks and crosses, in words of your own", () => {
    render(
      <List marker="check">
        <ListItem>Backups</ListItem>
        <ListItem marker="cross">Phone support</ListItem>
        <ListItem markerLabel="Included">Exports</ListItem>
        <ListItem markerLabel="">Imports</ListItem>
      </List>,
    );
    const said = items().map((item) => mark(item)?.textContent);
    expect(said).toEqual(["Yes", "No", "Included", ""]);
    expect(items()[0]?.querySelector("svg")?.closest("[aria-hidden]")).not.toBeNull();
  });

  it("takes an icon for the mark, silent unless it has a label", () => {
    render(
      <List>
        <ListItem icon={<svg data-testid="clock" />}>Open from 8 to 6</ListItem>
        <ListItem icon={<svg />} markerLabel="Phone">
          030 1234
        </ListItem>
        <ListItem icon={null}>Closed on Mondays</ListItem>
      </List>,
    );
    expect(screen.getByTestId("clock").closest("[aria-hidden=true]")).not.toBeNull();
    expect(mark(items()[0])?.textContent).toBe("");
    expect(mark(items()[1])?.textContent).toBe("Phone");
    expect(mark(items()[2])?.querySelector("[data-slot=list-disc]")).not.toBeNull();
  });

  it("keeps the number of an item with an icon in a list that counts", () => {
    render(
      <List marker="number">
        <ListItem icon={<svg data-testid="icon" />}>First</ListItem>
        <ListItem>Second</ListItem>
      </List>,
    );
    // Its display stays list-item, which is what the browser counts.
    expect(items()[0]).toHaveClass("list-none");
    expect(items()[0]?.className).not.toMatch(/\bgrid\b/);
  });

  it("gives a list in a list the next mark, and its spacing and tone", () => {
    render(
      <List spacing="roomy" tone="primary">
        <ListItem>
          Fruit
          <List aria-label="Fruit">
            <ListItem>Apples</ListItem>
          </List>
        </ListItem>
      </List>,
    );
    const inner = screen.getByRole("list", { name: "Fruit" });
    expect(inner).toHaveAttribute("data-marker", "dash");
    expect(inner).toHaveAttribute("data-spacing", "roomy");
    expect(inner).toHaveAttribute("data-tone", "primary");
    // It has the size of the text around it.
    expect(inner).not.toHaveAttribute("data-size");
    expect(within(inner).getByRole("listitem")).toHaveTextContent("Apples");
  });

  it("goes from numbers to letters to roman numbers", () => {
    render(
      <List marker="number">
        <ListItem>
          <List>
            <ListItem>
              <List>
                <ListItem>
                  <List marker="disc">
                    <ListItem>Deep</ListItem>
                  </List>
                </ListItem>
              </List>
            </ListItem>
          </List>
        </ListItem>
      </List>,
    );
    const marks = screen.getAllByRole("list").map((each) => each.getAttribute("data-marker"));
    expect(marks).toEqual(["number", "letter", "roman", "disc"]);
  });

  it("draws nothing without items", () => {
    const { container } = render(<List>{[null, false]}</List>);
    expect(container).toBeEmptyDOMElement();
  });

  it("draws no mark with none, and one item can go without", () => {
    render(
      <List marker="none">
        <ListItem>Plain</ListItem>
      </List>,
    );
    expect(mark(items()[0])).toBeNull();
    expect(list()).toHaveAttribute("role", "list");
  });

  it("renders on a server, and an item alone doesn't throw", () => {
    const html = renderToStaticMarkup(
      <List marker="number" start={2}>
        <ListItem>Stir</ListItem>
      </List>,
    );
    expect(html).toContain('start="2"');
    expect(renderToStaticMarkup(<ListItem>Alone</ListItem>)).toContain("Alone");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <List marker="check">
        <ListItem>Backups</ListItem>
        <ListItem marker="cross">
          Support
          <List marker="number">
            <ListItem>By mail</ListItem>
          </List>
        </ListItem>
      </List>,
    );
    await expectNoA11yViolations(container);
  });
});
