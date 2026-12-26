import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { AnchorHeading } from "./heading-anchor.js";

const heading = () => screen.getByRole("heading");
const row = () => heading().closest("[data-slot=anchor-heading]") as HTMLElement;
const sign = (name = "Copy link to this section Read the meter") =>
  screen.getByRole("button", { name });

beforeEach(() => history.replaceState(null, "", "/guide?tab=home#top"));
afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
});

it("is a heading named by its words alone, with a button beside it that says both", async () => {
  const { container } = render(<AnchorHeading level={3}>Read the meter</AnchorHeading>);
  expect(screen.getByRole("heading", { level: 3, name: "Read the meter" })).toHaveAttribute(
    "id",
    "read-the-meter",
  );
  expect(heading().textContent).toBe("Read the meter");
  expect(heading()).not.toContainElement(sign());
  await expectNoA11yViolations(container);
});

it("gives the row its class and style, and the heading all else", () => {
  const ref = createRef<HTMLElement>();
  render(
    <AnchorHeading ref={ref} className="mt-8" style={{ color: "red" }} lang="en" size="title-xl">
      Read the meter
    </AnchorHeading>,
  );
  expect(ref.current).toBe(heading());
  expect(heading()).toHaveAttribute("lang", "en");
  expect(heading()).toHaveAttribute("data-size", "title-xl");
  expect(heading()).not.toHaveClass("mt-8");
  expect(row()).toHaveClass("mt-8");
  expect(row()).toHaveStyle({ color: "rgb(255, 0, 0)" });
});

describe("its id", () => {
  it("comes from the words, however they are put together", () => {
    const { rerender } = render(
      <AnchorHeading>
        What’s <em>new</em> in {2}
        <svg aria-hidden="true">
          <title>Star</title>
        </svg>
        <span aria-hidden="true">→</span>
      </AnchorHeading>,
    );
    expect(heading()).toHaveAttribute("id", "whats-new-in-2");
    rerender(
      <AnchorHeading>
        インストール
        <br />
        する
      </AnchorHeading>,
    );
    expect(heading()).toHaveAttribute("id", "インストール-する");
    rerender(<AnchorHeading render={<h2>In the element</h2>} />);
    expect(heading()).toHaveAttribute("id", "in-the-element");
  });

  it("is the given one before all", () => {
    render(<AnchorHeading id="50%-off">Read the meter</AnchorHeading>);
    expect(heading()).toHaveAttribute("id", "50%-off");
    expect(sign()).toBeInTheDocument();
  });

  it("is missing without words, which development tells of, and then there is no sign", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <AnchorHeading>
        <img src="/logo.svg" alt="Glowyx" />
      </AnchorHeading>,
    );
    expect(heading()).not.toHaveAttribute("id");
    expect(screen.queryByRole("button")).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/no words.*Give it an `id`/));
  });

  it("is told of when it is on the page already", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <>
        <AnchorHeading>Example</AnchorHeading>
        <AnchorHeading id="example-2">Example</AnchorHeading>
      </>,
    );
    expect(warn).not.toHaveBeenCalled();
    render(<AnchorHeading>Example</AnchorHeading>);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('the id "example"'));
  });
});

it("draws nothing without words, as Heading does", () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const { container, rerender } = render(<AnchorHeading id="later">{""}</AnchorHeading>);
  expect(container).toBeEmptyDOMElement();
  rerender(<AnchorHeading id="later">Read the meter</AnchorHeading>);
  expect(heading()).toHaveAttribute("id", "later");
});

describe("a press", () => {
  it("copies the whole address, shows it in the bar and says so", async () => {
    const user = userEvent.setup();
    const jump = vi.fn();
    addEventListener("hashchange", jump);
    history.replaceState({ of: "a router", __NA: true }, "", "/guide?tab=home#top");
    const entries = history.length;
    render(<AnchorHeading>Read the meter</AnchorHeading>);
    await user.click(sign());
    await waitFor(() => expect(row().querySelector("[data-copied]")).not.toBeNull());
    expect(await navigator.clipboard.readText()).toBe(
      `${location.origin}/guide?tab=home#read-the-meter`,
    );
    await waitFor(() => expect(location.hash).toBe("#read-the-meter"));
    expect(location.search).toBe("?tab=home");
    expect(history.length).toBe(entries);
    // Without its mark, or Next.js would write the old address back.
    expect(history.state).toEqual({ of: "a router" });
    expect(jump).not.toHaveBeenCalled();
    const status = row().querySelector("[data-slot=copy-button-status]");
    await waitFor(() => expect(status).toHaveTextContent("Copied"));
    // The name stays what it was.
    expect(sign()).toHaveFocus();
    removeEventListener("hashchange", jump);
  });

  it("writes letters that an address can't hold in the way that it can", async () => {
    const user = userEvent.setup();
    render(<AnchorHeading id="50%-für-Müller">Read the meter</AnchorHeading>);
    await user.click(sign());
    await waitFor(() => expect(location.hash).toBe("#50%25-f%C3%BCr-M%C3%BCller"));
    expect(await navigator.clipboard.readText()).toBe(location.href);
  });

  it("goes to the heading when the browser refuses", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("No"));
    vi.spyOn(navigator.clipboard, "write").mockRejectedValue(new Error("No"));
    render(<AnchorHeading errorLabel="It can’t be copied">Read the meter</AnchorHeading>);
    await user.click(sign());
    await waitFor(() => expect(location.hash).toBe("#read-the-meter"));
    expect(await screen.findAllByText("It can’t be copied")).not.toHaveLength(0);
  });

  it("copies all the same when the address bar can't be changed", async () => {
    const user = userEvent.setup();
    vi.spyOn(history, "replaceState").mockImplementation(() => {
      throw new DOMException("Too many", "SecurityError");
    });
    render(<AnchorHeading>Read the meter</AnchorHeading>);
    await user.click(sign());
    await waitFor(() => expect(row().querySelector("[data-copied]")).not.toBeNull());
    await act(async () => {});
    expect(await navigator.clipboard.readText()).toMatch(/#read-the-meter$/);
  });

  it("is a link with `go`", () => {
    render(
      <AnchorHeading action="go" mark="link">
        日本
      </AnchorHeading>,
    );
    expect(screen.getByRole("link", { name: "Link to this section 日本" })).toHaveAttribute(
      "href",
      "#%E6%97%A5%E6%9C%AC",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});

it("without a mark it only has an address, and keeps no room for a sign", () => {
  render(<AnchorHeading mark="none">Read the meter</AnchorHeading>);
  expect(heading()).toHaveAttribute("id", "read-the-meter");
  expect(screen.queryByRole("button")).toBeNull();
  expect(row().className).not.toMatch(/\bpe-8|px-8/);
});

it("takes other words", () => {
  render(
    <AnchorHeading copyLabel="Link kopieren:" level={2}>
      Zähler
    </AnchorHeading>,
  );
  expect(sign("Link kopieren: Zähler")).toBeInTheDocument();
});

it("is whole in a server's HTML", () => {
  const html = renderToString(<AnchorHeading>Read the meter</AnchorHeading>);
  expect(html).toContain('id="read-the-meter"');
  expect(html).toContain("Copy link to this section");
});

it.runIf(hasServerComponents)("finds the words that a server component hands over", async () => {
  const word = await fromServer(<em>the meter</em>);
  render(<AnchorHeading>Read {word}</AnchorHeading>);
  expect(heading()).toHaveAttribute("id", "read-the-meter");
});
