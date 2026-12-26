import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef, forwardRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TreeNode } from "../../lib/tree-data.js";
import { OrgChart, OrgChartNode, type OrgChartNodeProps, type OrgChartProps } from "./org-chart.js";

// The places of cards and lines, scrolling and the two layouts are in e2e/items/org-chart.spec.ts.

const company: TreeNode<string>[] = [
  {
    id: "ana",
    label: "Ana Silva",
    data: "Director",
    children: [
      {
        id: "tom",
        label: "Tom Baker",
        data: "Design",
        children: [
          {
            id: "lea",
            label: "Lea Fischer",
            data: "Screens",
            children: [{ id: "noah", label: "Noah Clarke", data: "Research" }],
          },
        ],
      },
      { id: "mei", label: "Mei Tanaka", data: "Web" },
    ],
  },
];

const Company = (props: Partial<OrgChartProps<TreeNode<string>>>) => (
  <OrgChart label="Company" nodes={company} {...props} />
);

/** An owner who takes its time before it opens what it is asked to. */
const later = { answer: () => {} };
function Owner({ focusId }: { focusId?: string }) {
  const [open, setOpen] = useState(["ana"]);
  return (
    <Company
      expanded={open}
      onExpandedChange={(ids) => {
        later.answer = () => setOpen(ids);
      }}
      focusId={focusId}
    />
  );
}

const RouterLink = forwardRef<HTMLAnchorElement, ComponentProps<"a">>(
  function RouterLink(props, ref) {
    return <a ref={ref} data-router="" {...props} />;
  },
);
const One = (props: OrgChartNodeProps) => (
  <OrgChart label="Company" nodes={[{ id: "ana", label: "Ana Silva" }]}>
    {() => <OrgChartNode {...props} />}
  </OrgChart>
);

const seen = () =>
  [...document.querySelectorAll("[data-slot=org-chart-node-name]")].map((one) => one.textContent);
const team = (name: string) => screen.getByRole("button", { name: new RegExp(` under ${name}$`) });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("OrgChart", () => {
  it("shows two levels at first, and as many as it is told", () => {
    const { rerender } = render(<Company />);
    expect(seen()).toEqual(["Ana Silva", "Tom Baker", "Mei Tanaka"]);
    rerender(<Company key="1" defaultOpenDepth={1} />);
    expect(seen()).toEqual(["Ana Silva"]);
    rerender(<Company key="9" defaultOpenDepth={9} />);
    expect(seen()).toHaveLength(5);
    rerender(<Company key="all" defaultExpanded />);
    expect(seen()).toHaveLength(5);
    rerender(<Company key="none" defaultExpanded={[]} />);
    expect(seen()).toEqual(["Ana Silva"]);
  });

  it("opens its first levels when the people come later", async () => {
    const onExpandedChange = vi.fn();
    const show = (nodes: TreeNode<string>[], props?: Partial<OrgChartProps<TreeNode<string>>>) => (
      <Company nodes={nodes} onExpandedChange={onExpandedChange} {...props} />
    );
    const { rerender } = render(show([]));
    rerender(show(company));
    expect(seen()).toEqual(["Ana Silva", "Tom Baker", "Mei Tanaka"]);
    // Nobody has pressed anything.
    expect(onExpandedChange).not.toHaveBeenCalled();
    await userEvent.click(team("Ana Silva"));
    expect(onExpandedChange).toHaveBeenLastCalledWith([]);
    // What people did stays, also when all go and come again.
    rerender(show([]));
    rerender(show(company));
    expect(seen()).toEqual(["Ana Silva"]);

    rerender(show([], { key: "all", defaultExpanded: true }));
    rerender(show(company, { key: "all", defaultExpanded: true }));
    expect(seen()).toHaveLength(5);
  });

  it("opens and closes a team, and says how many are in it", async () => {
    const onExpandedChange = vi.fn();
    const user = userEvent.setup();
    render(<Company onExpandedChange={onExpandedChange} />);
    const tom = team("Tom Baker");
    expect(tom).toHaveAccessibleName("2 under Tom Baker");
    expect(tom).toHaveAttribute("aria-expanded", "false");
    await user.click(tom);
    expect(tom).toHaveAttribute("aria-expanded", "true");
    expect(onExpandedChange).toHaveBeenLastCalledWith(["ana", "tom"]);
    expect(seen()).toContain("Lea Fischer");
    await user.keyboard("{Enter}");
    expect(tom).toHaveAttribute("aria-expanded", "false");
    expect(tom).toHaveFocus();
    expect(onExpandedChange).toHaveBeenLastCalledWith(["ana"]);
  });

  it("leaves what is open to its owner", async () => {
    const onExpandedChange = vi.fn();
    render(<Company expanded={["ana"]} onExpandedChange={onExpandedChange} />);
    await userEvent.click(team("Tom Baker"));
    expect(onExpandedChange).toHaveBeenCalledWith(["ana", "tom"]);
    expect(team("Tom Baker")).toHaveAttribute("aria-expanded", "false");
  });

  it("is made of lists that say who is below whom", () => {
    render(<Company defaultExpanded />);
    const box = screen.getByRole("group", { name: "Company" });
    const top = within(box).getAllByRole("list")[0] as HTMLElement;
    expect(top.children).toHaveLength(1);
    const lists = within(top).getAllByRole("list");
    expect(lists.map((list) => list.children.length)).toEqual([2, 1, 1]);
    // A leaf has no button.
    expect(screen.queryByRole("button", { name: /Mei/ })).toBeNull();
  });

  it("opens the way to the one in focus, on a server too", () => {
    const html = renderToString(<Company focusId="noah" />);
    expect(html).toContain("Noah Clarke");
    const onExpandedChange = vi.fn();
    const { rerender } = render(<Company onExpandedChange={onExpandedChange} />);
    expect(seen()).not.toContain("Noah Clarke");
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    rerender(<Company onExpandedChange={onExpandedChange} focusId="noah" />);
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
    expect(onExpandedChange).toHaveBeenCalledWith(["ana", "lea", "tom"]);
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toHaveTextContent("Noah Clarke");
    const now = document.querySelectorAll("[aria-current]");
    expect(now).toHaveLength(1);
    expect(now[0]).toHaveTextContent("Noah Clarke");
    const way = [...document.querySelectorAll("li[data-way=on]")];
    expect(way).toHaveLength(4);
    // The same one again changes nothing, and nobody leaves everything open.
    rerender(<Company onExpandedChange={onExpandedChange} focusId="noah" size="lg" />);
    rerender(<Company onExpandedChange={onExpandedChange} focusId={null} />);
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(seen()).toContain("Noah Clarke");
    expect(document.querySelector("[aria-current]")).toBeNull();
    // @ts-expect-error: jsdom has none.
    delete Element.prototype.scrollIntoView;
  });

  it("doesn't scroll the page to the one that is in focus from the start", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    render(<Company focusId="noah" />);
    expect(seen()).toContain("Noah Clarke");
    expect(scroll).not.toHaveBeenCalled();
    // @ts-expect-error: jsdom has none.
    delete Element.prototype.scrollIntoView;
  });

  it("asks an owner to open the way, and scrolls once it is open", () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { rerender } = render(<Owner />);
    rerender(<Owner focusId="noah" />);
    expect(scroll).not.toHaveBeenCalled();
    act(() => later.answer());
    expect(seen()).toContain("Noah Clarke");
    expect(scroll).toHaveBeenCalledTimes(1);
    // @ts-expect-error: jsdom has none.
    delete Element.prototype.scrollIntoView;
  });

  it("ignores a focus on somebody who isn't there", () => {
    render(<Company focusId="nobody" />);
    expect(document.querySelector("[aria-current]")).toBeNull();
  });

  it("takes a list in which everybody names the one above, with numbers as ids", async () => {
    const rows = [
      { nr: 1, name: "Ana", lead: null },
      { nr: 2, name: "Tom", lead: 1 },
      { nr: 3, name: "Lea", lead: 2 },
    ];
    render(
      <OrgChart
        label="Company"
        nodes={rows}
        getId={(row) => row.nr}
        getParentId={(row) => row.lead}
        getLabel={(row) => row.name}
        defaultExpanded={["1"]}
      >
        {(row, { level, count, isOpen }) => (
          <OrgChartNode description={`${row.nr} ${level} ${count} ${isOpen}`} />
        )}
      </OrgChart>,
    );
    expect(screen.getByText("1 1 2 true")).toBeInTheDocument();
    await userEvent.click(team("Tom"));
    expect(screen.getByText("2 2 1 true")).toBeInTheDocument();
    expect(screen.getByText("3 3 0 false")).toBeInTheDocument();
  });

  it("draws only what is new when one team of a thousand people opens", async () => {
    const drawn = vi.fn();
    const nodes: TreeNode[] = [
      {
        id: "top",
        label: "Top",
        children: Array.from({ length: 200 }, (_, at) => ({
          id: `lead ${at}`,
          label: `Lead ${at}`,
          children: Array.from({ length: 5 }, (_, one) => ({
            id: `${at} ${one}`,
            label: `${at} ${one}`,
          })),
        })),
      },
    ];
    const draw = (node: TreeNode) => {
      drawn(node.id);
      return <span>{node.label}</span>;
    };
    render(
      <OrgChart label="Many" nodes={nodes}>
        {draw}
      </OrgChart>,
    );
    expect(drawn).toHaveBeenCalledTimes(201);
    drawn.mockClear();
    await userEvent.click(team("Lead 7"));
    // Itself, and the five below.
    expect(drawn).toHaveBeenCalledTimes(6);
  });

  it("says so when there is nobody", () => {
    const { rerender } = render(<OrgChart label="Company" nodes={[]} />);
    expect(screen.getByText("Nobody here yet")).toBeInTheDocument();
    rerender(<OrgChart label="Firma" nodes={[]} labels={{ empty: "Noch niemand" }} />);
    expect(screen.getByText("Noch niemand")).toBeInTheDocument();
  });

  it("takes words, a class, a ref and any other prop", () => {
    const ref = createRef<HTMLElement>();
    render(
      <OrgChart
        ref={ref}
        label="Company"
        nodes={company}
        id="chart"
        className="mt-9"
        labels={{ team: (name, count) => `${count} bei ${name}` }}
      />,
    );
    expect(ref.current).toHaveAttribute("id", "chart");
    expect(ref.current).toHaveClass("mt-9");
    expect(screen.getByRole("button", { name: "2 bei Tom Baker" })).toBeInTheDocument();
  });
});

describe("OrgChartNode", () => {
  it("shows the name of its node, a text and initials", () => {
    const { container } = render(<One description="Director" note="Also reports to Ben" />);
    expect(seen()).toEqual(["Ana Silva"]);
    expect(screen.getByText("Director")).toBeInTheDocument();
    expect(screen.getByText("Also reports to Ben")).toBeInTheDocument();
    // The picture says nothing that the name doesn't.
    expect(screen.getByText("AS").closest("[aria-hidden=true]")).not.toBeNull();
    expect(container.querySelector("a, [data-slot=org-chart-node-press]")).toBeNull();
  });

  it("takes a name of its own, and something else for a picture", () => {
    render(<One name="Board" media={<i>B</i>} />);
    expect(seen()).toEqual(["Board"]);
    expect(screen.getByText("B").tagName).toBe("I");
    expect(document.querySelector("[data-slot=avatar]")).toBeNull();
  });

  it("is a link with a safe address, also one of your router", () => {
    const { rerender } = render(<One href="/people/ana" />);
    expect(screen.getByRole("link", { name: "Ana Silva" })).toHaveAttribute("href", "/people/ana");
    rerender(<One href="/people/ana" linkRender={<RouterLink />} />);
    const link = screen.getByRole("link", { name: "Ana Silva" });
    expect(link).toHaveAttribute("href", "/people/ana");
    expect(link).toHaveAttribute("data-router");
    rerender(<One href={["javascript", "alert(1)"].join(":")} linkRender={<RouterLink />} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(seen()).toEqual(["Ana Silva"]);
  });

  it("is a button with onClick", async () => {
    const onClick = vi.fn();
    render(<One onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Ana Silva" });
    expect(button).toHaveAttribute("type", "button");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("stands outside of a chart too", () => {
    render(<OrgChartNode name="Ana Silva" vacant tone="info" />);
    const card = document.querySelector("[data-slot=org-chart-node]");
    expect(card).toHaveAttribute("data-vacant");
    expect(card).toHaveAttribute("data-tone", "info");
    expect(screen.queryByText("AS")).toBeNull();
  });
});
