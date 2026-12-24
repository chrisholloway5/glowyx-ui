import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SequenceDiagram, type SequenceDiagramProps } from "./sequence-diagram.js";

const diagram = (props: Partial<SequenceDiagramProps> = {}) => (
  <SequenceDiagram
    label="Signing in"
    actors={[
      { id: "browser", label: "Browser", kind: "person" },
      { id: "server", label: "Server" },
    ]}
    steps={[
      { from: "browser", to: "server", text: "Password" },
      { from: "server", to: "server", text: "Checks it" },
      { from: "server", to: "browser", text: "Token", kind: "answer", note: "Good for a day" },
    ]}
    {...props}
  />
);
const messages = () =>
  [...document.querySelectorAll("[data-slot=sequence-diagram-message]")].map(
    (message) => message.textContent,
  );

afterEach(() => vi.useRealTimers());

describe("SequenceDiagram", () => {
  it("is a figure with an ordered list that says each step in words, once", () => {
    render(diagram());
    const figure = screen.getByRole("figure", { name: "Signing in" });
    const steps = within(figure)
      .getAllByRole("list")
      .find((list) => list.tagName === "OL") as HTMLElement;
    expect(within(steps).getAllByRole("listitem")).toHaveLength(3);
    expect(messages()).toEqual([
      "1Browser to Server: Password",
      "2Server to itself: Checks it",
      "3Server answers Browser: Token Good for a day",
    ]);
  });

  it("draws the same markup for each layout, but for the container that asks for columns", () => {
    const place = () => document.querySelector("[data-slot=sequence-diagram-place]");
    const { rerender } = render(diagram({ layout: "list" }));
    const list = place()?.innerHTML;
    expect(place()).not.toHaveClass("@container/steps");
    rerender(diagram());
    expect(place()).toHaveClass("@container/steps");
    expect(place()?.innerHTML).toBe(list);
  });

  it("says groups as lists of their own, with their label before them", () => {
    render(
      diagram({
        steps: [
          {
            group: "loop",
            label: "three times",
            steps: [
              {
                group: "if",
                label: "it is right",
                steps: [{ from: "browser", to: "server", text: "One" }],
                else: [{ from: "browser", to: "server", text: "Two", kind: "lost" }],
                elseLabel: "after a minute",
              },
            ],
          },
          { note: "Both agree", over: ["browser", "server"] },
        ],
      }),
    );
    const outer = document.querySelector("[data-group=loop]") as HTMLElement;
    expect(outer.textContent).toBe(
      "Repeat three timesIf it is right1Browser to Server: OneOtherwise after a minute2Browser to Server, which never arrives: Two",
    );
    expect(outer.querySelectorAll("ol")).toHaveLength(3);
    expect(document.querySelector("[data-slot=sequence-diagram-note]")).toHaveTextContent(
      "Note on Browser, Server: Both agree",
    );
  });

  it("shows actors that nobody listed", () => {
    render(diagram({ steps: [{ from: "browser", to: "Mail", text: "Hello", kind: "async" }] }));
    expect(document.querySelector("[data-slot=sequence-diagram-actors]")).toHaveTextContent(
      "BrowserServerMail",
    );
    expect(messages()).toEqual(["1Browser tells Mail, without waiting: Hello"]);
  });

  it("leaves out numbers and bars, and takes other words", () => {
    render(
      diagram({
        numbers: false,
        activations: false,
        text: { call: (from, to) => `${from} an ${to}:` },
      }),
    );
    expect(messages()[0]).toBe("Browser an Server: Password");
    expect(document.querySelector("[data-slot=sequence-diagram-bar]")).toBeNull();
  });

  it("lights a message, and says the next one", () => {
    vi.useFakeTimers();
    const { rerender } = render(diagram({ active: 1 }));
    const lit = () => document.querySelector("[aria-current=step]");
    expect(lit()).toHaveTextContent("Password");
    act(() => vi.advanceTimersByTime(1000));
    // What is there from the start isn't news.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    rerender(diagram({ active: 3 }));
    expect(lit()).toHaveTextContent("Token");
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("status")).toHaveTextContent(
      "3. Server answers Browser: Token Good for a day",
    );
    rerender(diagram({ active: null }));
    expect(lit()).toBeNull();
  });

  it("fades nothing for a number that no message has, such as 0 before a walk begins", () => {
    const look = () => document.querySelector("[data-slot=sequence-diagram-steps]")?.innerHTML;
    const { rerender } = render(diagram());
    const plain = look();
    for (const active of [0, 4, -1, Number.NaN]) {
      rerender(diagram({ active }));
      expect(look()).toBe(plain);
    }
  });

  it("has a button for each message where they can be pressed", async () => {
    const onActiveChange = vi.fn();
    const { rerender } = render(diagram());
    expect(screen.queryByRole("button")).toBeNull();
    rerender(diagram({ onActiveChange }));
    await userEvent.click(screen.getByRole("button", { name: "Server answers Browser: Token" }));
    expect(onActiveChange).toHaveBeenCalledWith(3);
    expect(document.querySelector("[aria-current=step]")).toHaveTextContent("Token");
  });

  it("says that there is nothing, and hands on what else it gets", () => {
    render(diagram({ steps: [], emptyLabel: "No steps yet", id: "flow", className: "w-full" }));
    const figure = screen.getByRole("figure");
    expect(figure).toHaveTextContent("No steps yet");
    expect(figure).toHaveAttribute("id", "flow");
    expect(figure).toHaveClass("w-full");
  });

  it("is drawn whole on a server", () => {
    expect(renderToString(diagram())).toContain("Good for a day");
  });
});
