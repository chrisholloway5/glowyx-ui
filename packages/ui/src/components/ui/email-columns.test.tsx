import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderEmail } from "../../lib/render-email.js";
import { EmailColumn, EmailColumns } from "./email-columns.js";
import { EmailFrame } from "./email-frame.js";
import { EmailText } from "./email-text.js";

const send = (children: ReactNode, dir: "ltr" | "rtl" = "ltr") =>
  renderEmail(
    <EmailFrame title="A" dir={dir}>
      {children}
    </EmailFrame>,
  );
const places = (html: string) =>
  [...html.matchAll(/display:inline-block;[^"]*max-width:(\d+)px/g)].map(([, wide]) =>
    Number(wide),
  );

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe("EmailColumns", () => {
  it("shares the width, less the space between, and never asks for more", async () => {
    const halves = await send(
      <EmailColumns>
        <EmailText>One</EmailText>
        <EmailText>Two</EmailText>
      </EmailColumns>,
    );
    expect(halves.problems).toEqual([]);
    expect(places(halves.html)).toEqual([263, 263]);
    const thirds = await send(
      <EmailColumns widths="thirds" gap={20} width={600}>
        <EmailText>One</EmailText>
        <EmailText>Two</EmailText>
        <EmailText>Three</EmailText>
      </EmailColumns>,
    );
    expect(places(thirds.html)).toEqual([186, 186, 186]);
    const rest = await send(
      <EmailColumns widths="third-rest">
        <EmailText>One</EmailText>
        <EmailText>Two</EmailText>
      </EmailColumns>,
    );
    expect(places(rest.html)).toEqual([175, 350]);
  });

  it("needs no media query to fall, and has a table for Outlook", async () => {
    const { html } = await send(
      <EmailColumns align="middle">
        <EmailText>One</EmailText>
        <EmailText>Two</EmailText>
      </EmailColumns>,
    );
    // The one there is, is for the dark.
    expect(html.match(/@media/g)).toHaveLength(1);
    expect(html).toContain("@media (prefers-color-scheme:dark)");
    expect(html.match(/<!--\[if mso\]><td valign="middle" width="263">/g)).toHaveLength(2);
    expect(html).toContain('<!--[if mso]><td valign="middle" width="16">');
  });

  it("keeps the order of the words, and can have the last one first on a phone", async () => {
    const columns = (first?: "end", dir?: "rtl") => (
      <EmailColumns first={first} dir={dir} widths="rest-third">
        <EmailText>Words</EmailText>
        <EmailText>Picture</EmailText>
      </EmailColumns>
    );
    expect((await send(columns())).text).toBe("Words\n\nPicture\n");
    const turned = await send(columns("end"));
    expect(turned.text).toBe("Picture\n\nWords\n");
    // The narrow one comes first in the mail, and the line begins at the right.
    expect(places(turned.html)).toEqual([175, 350]);
    expect(turned.html).toMatch(
      /<div dir="rtl" style="font-size:0;line-height:0;text-align:right">/,
    );
    expect(
      turned.html.match(/<div dir="ltr" style="display:inline-block[^"]*text-align:left"/g),
    ).toHaveLength(2);
    const arabic = await send(columns("end", "rtl"), "rtl");
    expect(arabic.html).toMatch(
      /<div dir="ltr" style="font-size:0;line-height:0;text-align:left">/,
    );
    expect(
      arabic.html.match(/<div dir="rtl" style="display:inline-block[^"]*text-align:right"/g),
    ).toHaveLength(2);
  });

  it("stands in Outlook in the same order as elsewhere", async () => {
    /** The way of the row and of each place in it, and what stands there, as Outlook on Windows reads it. */
    const inOutlook = async (first: "start" | "end", dir: "ltr" | "rtl") => {
      const { html } = await send(
        <EmailColumns first={first} dir={dir}>
          <EmailText>One</EmailText>
          <EmailText>Two</EmailText>
        </EmailColumns>,
        dir,
      );
      const row = /<!--\[if mso\]><table role="presentation" dir="(ltr|rtl)"[^>]*><tr>/.exec(html);
      const words = [...html.matchAll(/>(One|Two)</g)].map(([, word]) => word);
      // From left to right.
      return row?.[1] === "rtl" ? words.reverse() : words;
    };
    expect(await inOutlook("start", "ltr")).toEqual(["One", "Two"]);
    expect(await inOutlook("end", "ltr")).toEqual(["One", "Two"]);
    expect(await inOutlook("start", "rtl")).toEqual(["Two", "One"]);
    expect(await inOutlook("end", "rtl")).toEqual(["Two", "One"]);
  });

  it("begins at the right in a mail that runs from right to left", async () => {
    const { html } = await send(
      <EmailColumns>
        <EmailText>One</EmailText>
        <EmailText>Two</EmailText>
      </EmailColumns>,
      "rtl",
    );
    expect(html).toContain('<div style="font-size:0;line-height:0;text-align:right">');
  });

  it("says when there are more or fewer than it has room for", async () => {
    const { problems } = await send(
      <EmailColumns>
        <EmailText>One</EmailText>
      </EmailColumns>,
    );
    expect(problems).toEqual([
      'EmailColumns with widths="halves" has 2 columns, and 1 were given.',
    ]);
  });
});

describe("EmailColumn", () => {
  it("holds several parts, on a ground of its own if it is told to", () => {
    render(
      <EmailColumn tone="muted" align="center" id="facts">
        <EmailText>One</EmailText>
        <EmailText>Two</EmailText>
      </EmailColumn>,
    );
    const cell = screen.getByText("One").closest("td");
    expect(cell).toContainElement(screen.getByText("Two"));
    expect(cell).toHaveAttribute("align", "center");
    expect(cell?.style.backgroundColor).toBe("var(--glowyx-email-background)");
    expect(cell?.closest("table")).toHaveAttribute("id", "facts");
  });

  it("keeps its ground apart from what falls below it on a phone", () => {
    const { container, rerender } = render(<EmailColumn tone="muted">One</EmailColumn>);
    const space = () =>
      container.querySelector<HTMLElement>('[data-slot="email-column-space"] > * > * > td')?.style
        .padding;
    expect(space()).toMatch(/^0(px)? 0(px)? 16px$/);
    rerender(
      <EmailColumn tone="muted" space={0}>
        One
      </EmailColumn>,
    );
    expect(space()).toBeUndefined();
    rerender(<EmailColumn>One</EmailColumn>);
    expect(space()).toBeUndefined();
  });
});
