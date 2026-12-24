import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
} from "./description-list.js";

const values = () => [...document.querySelectorAll("dd")];

describe("DescriptionList", () => {
  it("is a dl with each pair in a div, from data and from parts", () => {
    const { container, rerender } = render(
      <DescriptionList items={[{ term: "Status", value: "Sent" }]} />,
    );
    const whole = "<dl><div><dt>Status</dt><dd>Sent</dd></div></dl>";
    const plain = () => {
      const copy = container.cloneNode(true) as HTMLElement;
      for (const element of copy.querySelectorAll("*")) {
        for (const { name } of [...element.attributes]) element.removeAttribute(name);
      }
      return copy.innerHTML;
    };
    expect(plain()).toBe(whole);
    rerender(
      <DescriptionList>
        <DescriptionItem>
          <DescriptionTerm>Status</DescriptionTerm>
          <DescriptionValue>Sent</DescriptionValue>
        </DescriptionItem>
      </DescriptionList>,
    );
    expect(plain()).toBe(whole);
  });

  it("shows 0, and a dash with words for what is missing", () => {
    render(
      <DescriptionList
        items={[
          { term: "Open", value: 0 },
          { term: "Note", value: "" },
          { term: "Phone", value: null },
          { term: "Fax" },
          { term: "VAT", value: "  " },
          { term: "Paid", value: false },
        ]}
      />,
    );
    expect(values().map((value) => value.textContent)).toEqual([
      "0",
      ...Array(5).fill("–No value"),
    ]);
    expect(values()[1]?.querySelector("[aria-hidden]")?.textContent).toBe("–");
  });

  it("sees that several parts are nothing together", () => {
    const phone: string | null = null;
    render(
      <DescriptionList>
        <DescriptionValue>
          {phone} {undefined}
        </DescriptionValue>
        <DescriptionValue>{[]}</DescriptionValue>
        <DescriptionValue>
          {phone}
          {0}
        </DescriptionValue>
      </DescriptionList>,
    );
    expect(values().map((value) => value.textContent)).toEqual(["–No value", "–No value", "0"]);
  });

  it("takes words of your own for what is missing", () => {
    render(
      <DescriptionList emptyLabel="Kein Wert" items={[{ term: "Notiz" }]}>
        {null}
      </DescriptionList>,
    );
    expect(values()[0]?.textContent).toBe("–Kein Wert");
    render(<DescriptionValue empty="Not set" />);
    expect(values()[1]?.textContent).toBe("Not set");
  });

  it("names the copy button after its term", () => {
    render(
      <DescriptionList>
        <DescriptionItem>
          <DescriptionTerm>
            <b>Order</b> number
          </DescriptionTerm>
          <DescriptionValue copy="A-1042">A-1042</DescriptionValue>
        </DescriptionItem>
        <DescriptionItem>
          <DescriptionTerm>IBAN</DescriptionTerm>
          <DescriptionValue copy="GB00">GB00</DescriptionValue>
        </DescriptionItem>
        <DescriptionItem>
          <DescriptionTerm>Key</DescriptionTerm>
          <DescriptionValue copy="k" copyLabel="Copy the key of Garden">
            k
          </DescriptionValue>
        </DescriptionItem>
      </DescriptionList>,
    );
    expect(
      screen.getAllByRole("button").map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Copy order number", "Copy IBAN", "Copy the key of Garden"]);
  });

  it("names the copy buttons of its items, in another language too", () => {
    render(
      <DescriptionList
        copyLabel={(term) => `${term} kopieren`}
        items={[{ term: "Bestellnummer", value: "7", copy: "7" }]}
      />,
    );
    expect(screen.getByRole("button", { name: "Bestellnummer kopieren" })).toBeTruthy();
  });

  it("has nothing to copy without a value", () => {
    render(<DescriptionList items={[{ term: "Phone", value: "", copy: "" }]} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("cuts a span to three, and leaves out one of a single column", () => {
    render(
      <DescriptionList
        columns={3}
        items={[
          { term: "a", value: 1, span: 1 },
          { term: "b", value: 1, span: 2 },
          { term: "c", value: 1, span: 9 },
          { term: "d", value: 1, span: "full" },
        ]}
      />,
    );
    const items = [...document.querySelectorAll<HTMLElement>("[data-slot=description-item]")];
    expect(items.map((item) => item.dataset.span)).toEqual([undefined, "2", "3", "full"]);
  });

  it("hides an icon from screen readers", () => {
    render(<DescriptionTerm icon={<svg data-testid="icon" />}>Due</DescriptionTerm>);
    expect(screen.getByTestId("icon").closest("[aria-hidden=true]")).toBeTruthy();
    expect(document.querySelector("dt")?.textContent).toBe("Due");
  });

  it("puts the caller's class last, takes a name, and renders on a server", () => {
    const html = renderToString(
      <DescriptionList
        layout="table"
        termWidth="8rem"
        aria-label="Order"
        className="w-80"
        items={[{ term: "Status", value: "Sent" }]}
      />,
    );
    expect(html).toContain('aria-label="Order"');
    expect(html).toContain("--glowyx-description-list-term:8rem");
    expect(html).toMatch(/class="[^"]*w-80/);
    expect(html).not.toMatch(/class="[^"]*\bw-full\b/);
  });
});
