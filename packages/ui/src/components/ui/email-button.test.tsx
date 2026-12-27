import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderEmail } from "../../lib/render-email.js";
import { EmailButton, EmailButtonRow } from "./email-button.js";
import { EmailFrame, EmailSection } from "./email-frame.js";

const order = "https://alder.example/orders/2041";
const send = (children: ReactNode, props: { dir?: "ltr" | "rtl" } = {}) =>
  renderEmail(
    <EmailFrame title="A" {...props}>
      {children}
    </EmailFrame>,
  );

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

const link = () => screen.getByRole("link");
const face = () => link().closest("td") as HTMLElement;

describe("EmailButton", () => {
  it("is a link that fills its cell, without a picture", async () => {
    render(<EmailButton href={order}>See your order</EmailButton>);
    expect(link()).toHaveAttribute("href", order);
    expect(link()).toHaveAccessibleName("See your order");
    // The space inside is the link's own, so there is no edge of the cell that leads nowhere.
    expect(link()).toHaveStyle({ display: "block", padding: "12px 24px", lineHeight: "20px" });
    expect(face()).toHaveStyle({ padding: "0px" });
    const { html, problems } = await send(<EmailButton href={order}>See your order</EmailButton>);
    expect(problems).toEqual([]);
    expect(html).not.toMatch(/<img|url\(/);
  });

  it("has the theme's colours, in the dark its others, and room of its own for Outlook", async () => {
    const { html } = await send(<EmailButton href={order}>See your order</EmailButton>);
    const cell = /<td style="([^"]*background-color:#2351de[^"]*)" class="(dark-\d+)"/.exec(html);
    expect(cell?.[1]).toContain("mso-padding-alt:12px 24px");
    expect(cell?.[1]).toContain("border:1px solid #2351de");
    expect(html).toContain(`.${cell?.[2]}{background-color:#6e9aff !important`);
    // On the link and on what is in it, which some programs would paint blue.
    expect(html.match(/[^-]color:#fafcff/g)).toHaveLength(2);
  });

  it("has an address behind its words in the text version, and beneath it only when asked", async () => {
    const plain = await send(<EmailButton href={order}>See your order</EmailButton>);
    expect(plain.text).toBe(`See your order (${order})\n`);
    expect(plain.html).not.toContain(`>${order}<`);
    const both = await send(
      <EmailButton href={order} fallback>
        See your order
      </EmailButton>,
    );
    expect(both.html).toContain("If the button does nothing, open this address:");
    expect(both.html).toContain(`>${order}<`);
    // There it stands behind the words already.
    expect(both.text).toBe(plain.text);
  });

  it("is as wide as its words, or as its section", () => {
    const { rerender } = render(<EmailButton href={order}>Go</EmailButton>);
    const table = () => face().closest("table") as HTMLElement;
    expect(table()).toHaveStyle({ display: "inline-table" });
    expect(table()).not.toHaveAttribute("width");
    rerender(
      <EmailButton href={order} width="full" size="lg">
        Go
      </EmailButton>,
    );
    expect(table()).toHaveStyle({ display: "table" });
    expect(table()).toHaveAttribute("width", "100%");
    expect(link()).toHaveStyle({ padding: "14px 32px", lineHeight: "24px" });
  });

  it("stands where it is told to, from right to left too", async () => {
    const { html } = await send(
      <EmailButton href={order} align="end">
        Go
      </EmailButton>,
      { dir: "rtl" },
    );
    expect(html).toMatch(/<td style="padding:0 0 16px;text-align:left">/);
  });

  it("gives the link its own attributes and styles", () => {
    render(
      <EmailButton href={order} title="Order 2041" variant="outline" style={{ color: "#804000" }}>
        Go
      </EmailButton>,
    );
    expect(link()).toHaveAttribute("title", "Order 2041");
    expect(link()).toHaveStyle({ color: "#804000" });
  });

  it("leaves out an address that runs a script, and says so", async () => {
    const address = ["java", "script:alert(1)"].join("");
    const { html, problems } = await send(<EmailButton href={address}>Go</EmailButton>);
    expect(html).not.toContain("alert(1)");
    expect(problems.join()).toContain("script");
  });
});

describe("EmailButtonRow", () => {
  const row = (align?: "center") => (
    <EmailButtonRow align={align}>
      <EmailButton href="https://alder.example/yes">Yes, I'm coming</EmailButton>
      <EmailButton href="https://alder.example/no" variant="outline">
        No
      </EmailButton>
    </EmailButtonRow>
  );

  it("puts them beside each other, in a row of Outlook's own", async () => {
    const { html, text } = await send(<EmailSection>{row()}</EmailSection>);
    expect(html.match(/<!--\[if mso\]><td valign="top"><!\[endif\]-->/g)).toHaveLength(2);
    expect(html).toContain('<table role="presentation" dir="ltr" cellpadding="0"');
    expect(html.match(/display:inline-block;max-width:100%/g)).toHaveLength(2);
    expect(html).toContain("margin-right:8px");
    expect(text).toBe(
      "Yes, I'm coming (https://alder.example/yes)\nNo (https://alder.example/no)\n",
    );
  });

  it("stands in the middle in Outlook too", async () => {
    const { html } = await send(row("center"));
    expect(html).toContain(
      '<!--[if mso]><table role="presentation" dir="ltr" align="center" cellpadding="0" cellspacing="0" border="0"><tr><![endif]--><div style="text-align:center">',
    );
  });
});
