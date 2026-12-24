import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DirectionProvider } from "../../lib/direction-provider.js";
import { Tag, TagGroup, type TagGroupProps, TagRemove } from "./tag.js";

const people = ["Ada", "Ben", "Cleo", "Dina"];
const cross = (name: string) => screen.getByRole("button", { name: `Remove ${name}` });

function People({ start = people, ...props }: { start?: string[] } & Partial<TagGroupProps>) {
  const [names, setNames] = useState(start);
  return (
    <TagGroup
      label="People"
      items={names.map((name) => ({ value: name.toLowerCase(), label: name }))}
      onRemove={(value) => setNames(names.filter((name) => name.toLowerCase() !== value))}
      {...props}
    />
  );
}

/** What lets the last tag go that was asked to, as a server's answer does. */
const answer = { current: () => {} };

function Slow({ children }: { children: ReactNode }) {
  const [names, setNames] = useState(["Ada", "Ben"]);
  return (
    <>
      <TagGroup label="People">
        {names.map((name) => (
          <Tag
            key={name}
            onRemove={() => {
              answer.current = () => setNames(names.filter((one) => one !== name));
            }}
          >
            {name}
          </Tag>
        ))}
      </TagGroup>
      {children}
    </>
  );
}

describe("Tag", () => {
  it("is text without a stop for the Tab key, and renders on a server", async () => {
    render(<Tag>Design</Tag>);
    expect(screen.getByText("Design").closest("[data-slot=tag]")?.tagName).toBe("SPAN");
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    expect(renderToString(<Tag tone="hue-3">Design</Tag>)).toContain("Design");
  });

  it("is a link with href, and with a router's link", () => {
    const ref = createRef<HTMLElement>();
    render(
      <>
        <Tag ref={ref} href="/topics/design" className="rounded-full">
          Design
        </Tag>
        <Tag render={<a href="/topics/code" data-router="" />}>Code</Tag>
      </>,
    );
    expect(screen.getByRole("link", { name: "Design" })).toBe(ref.current);
    expect(ref.current).toHaveAttribute("href", "/topics/design");
    expect(ref.current).toHaveClass("rounded-full");
    expect(ref.current).not.toHaveClass("rounded-sm");
    expect(screen.getByRole("link", { name: "Code" })).toHaveAttribute("data-router");
  });

  it("keeps the link and the cross apart", async () => {
    const onRemove = vi.fn();
    render(
      <Tag href="/topics/design" onRemove={onRemove}>
        Design
      </Tag>,
    );
    const link = screen.getByRole("link", { name: "Design" });
    expect(within(link).queryByRole("button")).toBeNull();
    await userEvent.tab();
    expect(link).toHaveFocus();
    await userEvent.tab();
    expect(cross("Design")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("goes with Delete and Backspace, once while a key is held", () => {
    const onRemove = vi.fn();
    render(<Tag onRemove={onRemove}>Design</Tag>);
    fireEvent.keyDown(cross("Design"), { key: "Delete" });
    fireEvent.keyDown(cross("Design"), { key: "Backspace" });
    fireEvent.keyDown(cross("Design"), { key: "Backspace", repeat: true });
    fireEvent.keyDown(cross("Design"), { key: "Backspace", ctrlKey: true });
    expect(onRemove).toHaveBeenCalledTimes(2);
  });

  it("can't be followed or removed while it is disabled", () => {
    const onRemove = vi.fn();
    render(
      <>
        <Tag disabled href="/a">
          Design
        </Tag>
        <Tag disabled onRemove={onRemove}>
          Code
        </Tag>
      </>,
    );
    const link = screen.getByRole("link", { name: "Design" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).not.toHaveAttribute("href");
    expect(cross("Code")).toBeDisabled();
    fireEvent.keyDown(cross("Code"), { key: "Delete" });
    expect(onRemove).not.toHaveBeenCalled();
  });

  it("names its cross by the words in it, or as it is told", () => {
    render(
      <>
        <Tag onRemove={() => {}}>
          <b>Design</b> {2}
        </Tag>
        <Tag onRemove={() => {}} removeLabel="Design entfernen">
          Design
        </Tag>
      </>,
    );
    expect(cross("Design 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Design entfernen" })).toBeInTheDocument();
  });
});

describe("TagGroup", () => {
  it("is a named list", () => {
    render(
      <TagGroup label="Topics">
        <Tag>Design</Tag>
        <Tag>Code</Tag>
      </TagGroup>,
    );
    const group = screen.getByRole("group", { name: "Topics" });
    expect(within(within(group).getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
  });

  it("moves the focus to the next tag, then the one before, then the group", async () => {
    render(<People start={["Ada", "Ben", "Cleo"]} />);
    await userEvent.click(cross("Ben"));
    expect(cross("Cleo")).toHaveFocus();
    await userEvent.keyboard("{Delete}");
    expect(cross("Ada")).toHaveFocus();
    await userEvent.keyboard("{Backspace}");
    expect(screen.getByRole("group", { name: "People" })).toHaveFocus();
    expect(screen.getByText("None")).toBeInTheDocument();
  });

  it("says which tag has gone", () => {
    vi.useFakeTimers();
    render(<People labels={{ removed: (name) => `${name} ist weg` }} />);
    fireEvent.click(cross("Ada"));
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Ada ist weg");
    vi.useRealTimers();
  });

  it("leaves a tag alone that the app keeps, and its focus", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<TagGroup label="People" items={[{ value: "a", label: "Ada" }]} onRemove={() => {}} />);
    act(() => cross("Ada").focus());
    fireEvent.click(cross("Ada"));
    act(() => vi.advanceTimersByTime(1000));
    expect(cross("Ada")).toHaveFocus();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    vi.useRealTimers();
  });

  it("doesn't take the focus from somebody who has gone on", async () => {
    render(
      <Slow>
        <input aria-label="Name" />
      </Slow>,
    );
    await userEvent.click(cross("Ada"));
    await userEvent.click(screen.getByRole("textbox"));
    act(() => answer.current());
    expect(screen.queryByText("Ada")).toBeNull();
    expect(screen.getByRole("textbox")).toHaveFocus();
    await userEvent.click(cross("Ben"));
    act(() => answer.current());
    expect(screen.getByRole("group", { name: "People" })).toHaveFocus();
  });

  it("goes to the next one, and says so, when several go one after the other", () => {
    vi.useFakeTimers();
    const tags = (names: string[]) => (
      <TagGroup
        label="People"
        items={names.map((name) => ({ value: name, label: name }))}
        onRemove={() => {}}
      />
    );
    const { rerender } = render(tags(people));
    for (const name of ["Ada", "Ben"]) {
      act(() => cross(name).focus());
      fireEvent.click(cross(name));
    }
    rerender(tags(["Ben", "Cleo", "Dina"]));
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Ada removed");
    expect(cross("Ben")).toHaveFocus();
    rerender(tags(["Cleo", "Dina"]));
    expect(cross("Cleo")).toHaveFocus();
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Ben removed");
    vi.useRealTimers();
  });

  it("goes from cross to cross with the arrow keys, in the direction of reading", async () => {
    const { unmount } = render(<People />);
    act(() => cross("Ada").focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(cross("Ada")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowLeft}");
    expect(cross("Ben")).toHaveFocus();
    unmount();
    render(
      <DirectionProvider direction="rtl">
        <People />
      </DirectionProvider>,
    );
    act(() => cross("Ada").focus());
    await userEvent.keyboard("{ArrowLeft}");
    expect(cross("Ben")).toHaveFocus();
  });

  it("folds what is over max, and goes to the first new one", async () => {
    render(<People max={2} />);
    expect(screen.queryByText("Cleo")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "+2 more" }));
    expect(cross("Cleo")).toHaveFocus();
    expect(screen.queryByRole("button", { name: /more/ })).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });

  it("goes to a new one that can't be pressed too", async () => {
    render(
      <TagGroup label="Topics" max={1}>
        <Tag>Design</Tag>
        <Tag>Code</Tag>
      </TagGroup>,
    );
    await userEvent.click(screen.getByRole("button", { name: "+1 more" }));
    expect(screen.getByText("Code").closest("li")).toHaveFocus();
  });

  it("draws what it is given when it is empty, or nothing", () => {
    const { rerender } = render(<TagGroup label="Topics" empty="No topics yet" />);
    expect(screen.getByText("No topics yet")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
    rerender(<TagGroup label="Topics" empty={null} />);
    expect(screen.getByRole("group", { name: "Topics" })).toHaveTextContent("");
  });

  it("gives its look to tags without one", () => {
    render(
      <TagGroup label="Topics" size="lg" variant="outline">
        <Tag>Design</Tag>
        <Tag size="sm">Code</Tag>
      </TagGroup>,
    );
    const [design, code] = document.querySelectorAll("[data-slot=tag]");
    expect(design).toHaveAttribute("data-size", "lg");
    expect(design).toHaveAttribute("data-variant", "outline");
    expect(code).toHaveAttribute("data-size", "sm");
  });
});

it("has no axe violations", async () => {
  render(
    <main>
      <People max={2} />
      <TagGroup label="Topics" items={[{ value: "a", label: "Design", href: "/a" }]} />
      <Tag disabled href="/b">
        Code
      </Tag>
      <TagRemove label="Remove Ada" />
    </main>,
  );
  await expectNoA11yViolations(document.body);
});
