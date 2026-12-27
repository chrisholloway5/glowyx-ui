import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Parameter, ParameterGroup, ParameterList, ParameterType } from "./parameter-list.js";

const slot = (name: string, inside: ParentNode = document) => [
  ...inside.querySelectorAll<HTMLElement>(`[data-slot=${name}]`),
];
const names = () => slot("parameter-name").map((name) => name.textContent);

describe("ParameterList", () => {
  it("is a list of terms, each with its type, default and meaning", () => {
    render(
      <ParameterList
        items={[
          { name: "size", type: '"sm" | "md"', default: '"md"', description: "The height." },
          { name: "onSend", required: true },
        ]}
      />,
    );
    const [size, send] = slot("parameter") as [HTMLElement, HTMLElement];
    expect(size.parentElement?.tagName).toBe("DL");
    expect([...size.children].map((part) => [part.tagName, part.textContent])).toEqual([
      ["DT", "size"],
      ["DD", 'Type "sm" | "md"'],
      ["DD", 'Default "md"'],
      ["DD", "The height."],
    ]);
    expect([...send.children].map((part) => part.textContent)).toEqual(["onSendRequired"]);
  });

  it.each([
    ["", '""'],
    [" ", '" "'],
    [0, "0"],
    [false, "false"],
    [null, "null"],
  ])("shows a default of %j", (given, shown) => {
    render(<ParameterList items={[{ name: "a", default: given }]} />);
    expect(slot("parameter-value")[0]?.textContent).toBe(shown);
  });

  it("says nothing about a default that isn't there", () => {
    render(<ParameterList items={[{ name: "a", default: undefined }]} />);
    expect(slot("parameter-default")).toHaveLength(0);
  });

  it("draws nothing for no parameters", () => {
    const { container } = render(
      <>
        <ParameterList items={[]} />
        <ParameterList>{[]}</ParameterList>
        <ParameterList>{false}</ParameterList>
      </>,
    );
    expect(container.innerHTML).toBe("");
  });

  it("names the reason of a deprecated one, and keeps it", () => {
    render(
      <ParameterList
        items={[
          { name: "color", deprecated: "Use tone.", description: "The colour." },
          { name: "wide", deprecated: true },
          { name: "tall", deprecated: false },
        ]}
      />,
    );
    const rows = slot("parameter");
    expect(rows.map((row) => row.hasAttribute("data-deprecated"))).toEqual([true, true, false]);
    expect(rows[0]?.textContent).toBe("colorDeprecatedUse tone.The colour.");
    expect(rows[1]?.textContent).toBe("wideDeprecated");
  });

  it("opens fields below their parent, by their whole path", () => {
    render(
      <ParameterList
        openDepth={1}
        idPrefix="order"
        items={[
          {
            name: "address",
            fields: [{ name: "city" }, { name: "geo", fields: [{ name: "lat" }] }],
          },
        ]}
      />,
    );
    expect(names()).toEqual(["address", "address.city", "address.geo", "address.geo.lat"]);
    expect(slot("parameter-details").map((part) => part.hasAttribute("open"))).toEqual([
      true,
      false,
    ]);
    expect(slot("parameter-summary").map((part) => part.textContent)).toEqual([
      "2 fields of address",
      "1 field of address.geo",
    ]);
    expect(slot("parameter").map((row) => row.id)).toEqual([
      "order-address",
      "order-address.city",
      "order-address.geo",
      "order-address.geo.lat",
    ]);
  });

  it("gives addresses with a prefix only, none twice and each one a link leads to", () => {
    const items = [{ name: "id" }, { name: "id" }, { name: "[key: string]" }, { name: "größe" }];
    const { rerender } = render(<ParameterList items={items} />);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    rerender(<ParameterList items={items} idPrefix="q" />);
    const ids = slot("parameter").map((row) => row.id);
    expect(ids).toEqual(["q-id", "q-id-2", "q-[key:-string]", "q-größe"]);
    const links = screen.getAllByRole("link");
    expect(
      links.map((link) => decodeURIComponent(link.getAttribute("href")?.slice(1) ?? "")),
    ).toEqual(ids);
    expect(links[0]).toHaveAccessibleName("Link to id");
  });

  it("sorts without touching what it was given", () => {
    const items = [{ name: "b" }, { name: "c", required: true }, { name: "a" }] as const;
    const { rerender } = render(<ParameterList items={items} sort="by-name" />);
    expect(names()).toEqual(["a", "b", "c"]);
    rerender(<ParameterList items={items} sort="required-first" />);
    expect(names()).toEqual(["c", "b", "a"]);
    rerender(<ParameterList items={items} />);
    expect(names()).toEqual(["b", "c", "a"]);
  });

  it("shows markup in a name and a type as text", () => {
    render(<ParameterList items={[{ name: "<b>", type: "<img onerror=x>", example: "<i>" }]} />);
    expect(names()).toEqual(["<b>"]);
    expect(document.querySelector("b, img, i")).toBeNull();
  });

  it("takes its words from labels", () => {
    render(
      <ParameterList
        openDepth={1}
        labels={{ required: "Pflicht", default: "Standard", fields: (n, of) => `${of}: ${n}` }}
        items={[{ name: "a", required: true, default: 1, fields: [{ name: "b" }] }]}
      />,
    );
    expect(slot("parameter")[0]?.textContent).toContain("aPflichtStandard 1a: 1");
  });

  it("hands its ref and props on", () => {
    const list = createRef<HTMLElement>();
    const row = createRef<HTMLElement>();
    render(
      <ParameterList ref={list} className="mine" layout="stacked" size="sm">
        <Parameter ref={row} name="a" className="own" id="a" />
      </ParameterList>,
    );
    expect(list.current).toHaveClass("mine");
    expect(list.current).toHaveAttribute("data-layout", "stacked");
    expect(row.current).toHaveClass("own");
    expect(within(row.current as HTMLElement).getByRole("link")).toHaveAttribute("href", "#a");
  });

  it("counts the parameters in a fragment", () => {
    render(
      <ParameterList>
        <Parameter name="a">
          <>
            <Parameter name="b" parent="a" />
            <Parameter name="c" parent="a" />
          </>
          {null}
        </Parameter>
      </ParameterList>,
    );
    expect(slot("parameter-summary")[0]?.textContent).toBe("2 fields of a");
    expect(names()).toEqual(["a", "a.b", "a.c"]);
  });

  it("is whole on a server, and has nothing twice", () => {
    const html = renderToStaticMarkup(
      <ParameterList idPrefix="x" items={[{ name: "unique", description: "Once only." }]} />,
    );
    expect(html.match(/Once only\./g)).toHaveLength(1);
    expect(html.match(/>unique</g)).toHaveLength(1);
  });
});

describe("ParameterGroup", () => {
  it("puts a heading over its list", () => {
    render(
      <ParameterGroup title="Query" headingLevel={4} description="After the address.">
        <ParameterList items={[{ name: "page" }]} />
      </ParameterGroup>,
    );
    expect(screen.getByRole("heading", { level: 4 })).toHaveTextContent("Query");
    expect(slot("parameter-group-description")[0]).toHaveTextContent("After the address.");
  });
});

describe("ParameterType", () => {
  const parts = () => slot("parameter-type-part").map((part) => part.textContent);

  it.each([
    ['"a|b" | "c"', ['"a|b"', '| "c"']],
    ["| 1\n  | 2", ["1", "| 2"]],
    ["Array<string | number> | null", ["Array<string | number>", "| null"]],
    ["(value: string | null) => void | string", ["(value: string | null) => void | string"]],
    ["{ a: 1 | 2 } | [x | y]", ["{ a: 1 | 2 }", "| [x | y]"]],
    ["'it\\'s' | `a|b`", ["'it\\'s'", "| `a|b`"]],
    ["string", ["string"]],
  ])("splits %j where the union does", (type, expected) => {
    render(<ParameterType>{type}</ParameterType>);
    expect(parts()).toEqual(expected);
  });

  it("folds what is over 80 characters, and never one or two values alone", () => {
    const values = Array.from({ length: 30 }, (_, i) => `"value-${i}"`);
    const { rerender } = render(<ParameterType>{values.join(" | ")}</ParameterType>);
    const rest = slot("parameter-type-more")[0] as HTMLElement;
    expect(rest).not.toHaveAttribute("open");
    const hidden = slot("parameter-type-part", rest).length;
    expect(slot("parameter-summary")[0]?.textContent).toBe(`${hidden} more values`);
    expect(parts()).toHaveLength(30);
    expect(30 - hidden).toBeGreaterThan(3);

    rerender(<ParameterType limit={8}>{'"alpha" | "beta" | "gamma"'}</ParameterType>);
    expect(slot("parameter-type-more")).toHaveLength(0);
  });

  it("links the names it knows, but no address that runs a script", () => {
    render(
      <ParameterType links={{ Money: "/money", Evil: "java\nscript:alert(1)" }}>
        {'Array<Money> | Evil | "Money" | toString'}
      </ParameterType>,
    );
    const [money, evil, ...others] = screen.getAllByRole("link");
    expect(money).toHaveAttribute("href", "/money");
    expect(evil).not.toHaveAttribute("href");
    expect(others).toHaveLength(0);
  });

  it("reads a text without an end at once", () => {
    const type = `"${'\\"'.repeat(50_000)}`;
    const began = performance.now();
    const html = renderToStaticMarkup(<ParameterType>{type}</ParameterType>);
    expect(performance.now() - began).toBeLessThan(2000);
    expect(html.replaceAll(/<[^>]+>/g, "")).toBe(type.replaceAll('"', "&quot;"));
  });

  it("draws nothing strange for an empty type", () => {
    render(<ParameterType> </ParameterType>);
    expect(parts()).toEqual([]);
  });
});
