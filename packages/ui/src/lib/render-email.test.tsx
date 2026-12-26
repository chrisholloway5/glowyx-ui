import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmailFrame, EmailSection } from "../components/ui/email-frame.js";
import { emailColors } from "./email-parts.js";
import { renderEmail } from "./render-email.js";

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

const inFrame = (children: ReactElement | string, props: object = {}) => (
  <EmailFrame title="Your order" {...props}>
    {children}
  </EmailFrame>
);
const send = (children: ReactElement | string, props?: object) =>
  renderEmail(inFrame(children, props));
const read = (html: string) => new DOMParser().parseFromString(html, "text/html");

describe("the document", () => {
  it("is a whole one, with the language, the direction and the title of the frame", async () => {
    const { html } = await send("Hello", { lang: "ar", dir: "rtl", title: "طلبك <1>" });
    expect(html.startsWith("<!doctype html>")).toBe(true);
    const page = read(html);
    expect(page.documentElement.lang).toBe("ar");
    expect(page.documentElement.dir).toBe("rtl");
    expect(page.title).toBe("طلبك <1>");
    // Webmail throws html and body away, so the mail itself says both again.
    expect(page.body.firstElementChild?.getAttribute("dir")).toBe("rtl");
    expect(page.body.firstElementChild?.getAttribute("lang")).toBe("ar");
  });

  it("leaves no variable, no mark of ours and no logical side in it", async () => {
    const { html } = await send(
      <EmailSection>
        <p style={{ color: emailColors.muted, marginInlineStart: 8, textAlign: "end" }}>Hello</p>
      </EmailSection>,
    );
    expect(html).not.toMatch(/var\(|data-|inline-start|inline-end|text-align:(start|end)/);
    expect(html).toContain("margin-left:8px");
    expect(html).toContain("text-align:right");
  });

  it("writes the sides the other way round from right to left, and by the nearest dir", async () => {
    const { html } = await send(
      <div style={{ paddingInlineStart: 8 }}>
        <div dir="ltr" style={{ paddingInlineStart: 9, textAlign: "start" }}>
          A
        </div>
        <div style={{ borderInlineEnd: "1px solid red" }}>B</div>
      </div>,
      { dir: "rtl" },
    );
    expect(html).toContain("padding-right:8px");
    expect(html).toContain("padding-left:9px;text-align:left");
    expect(html).toContain("border-left:1px solid red");
  });

  it("gives old Outlook tables of a fixed width, which others don't see", async () => {
    const { html } = await send("Hello", { width: 480 });
    expect(html).toMatch(
      /<!--\[if mso\]><table [^>]*width="480"[^>]*><tr><td><!\[endif\]--><table/,
    );
    expect(html).toContain("</table><!--[if mso]></td></tr></table><![endif]-->");
  });

  it("keeps from old Outlook what the others hide", async () => {
    const { html } = await send(<i data-email-outlook="none">night</i>);
    expect(html).toContain("<!--[if !mso]><!--><i>night</i><!--<![endif]-->");
  });

  it("asks for an Email Frame", async () => {
    await expect(renderEmail(<p>Hello</p>)).rejects.toThrow(/EmailFrame/);
  });

  it("keeps the caller's own classes, styles and signs", async () => {
    const { html } = await send(
      <p className="own" style={{ fontFamily: '"A & B"', color: emailColors.text }}>
        {'5 < 6 & "so on"'}
      </p>,
    );
    const p = read(html).querySelector("p");
    expect(p?.classList.contains("own")).toBe(true);
    expect(p?.getAttribute("style")).toContain('font-family:"A & B"');
    expect(p?.textContent).toBe('5 < 6 & "so on"');
  });
});

describe("dark colours", () => {
  const p = (
    <p style={{ color: emailColors.text, borderBottom: `1px solid ${emailColors.border}` }}>A</p>
  );

  it("stand in one rule for each, and win over the colours on the elements", async () => {
    const { html } = await send(p, {
      theme: { text: "#111" },
      dark: { text: "#eee", border: "#333" },
    });
    const page = read(html);
    const found = page.querySelector("p");
    expect(found?.getAttribute("style")).toContain("color:#111111");
    const css = page.querySelector("style")?.textContent ?? "";
    const rules = [...(found?.classList ?? [])].map(
      (name) => new RegExp(`\\.${name}\\{([^}]*)\\}`).exec(css)?.[1],
    );
    expect(rules).toEqual(["color:#eeeeee!important", "border-bottom:1px solid #333333!important"]);
    expect(css).toContain("@media (prefers-color-scheme:dark)");
    expect(page.querySelector("meta[name=color-scheme]")?.getAttribute("content")).toBe(
      "light dark",
    );
  });

  it("aren't there for a mail that is always light", async () => {
    const { html } = await send(p, { mode: "light" });
    expect(html).not.toContain("prefers-color-scheme");
    expect(html).not.toContain("class=");
    expect(read(html).querySelector("meta[name=color-scheme]")?.getAttribute("content")).toBe(
      "light",
    );
  });

  it("are the only ones of a mail that is always dark", async () => {
    const { html } = await send(p, { mode: "dark", dark: { text: "#eee" } });
    expect(html).not.toContain("prefers-color-scheme");
    expect(html).toContain("color:#eeeeee");
  });
});

describe("the text version", () => {
  const text = async (children: ReactElement | string, props?: object) =>
    (await send(children, props)).text;

  it("has headings, paragraphs, lists and lines, with an empty line between them", async () => {
    expect(
      await text(
        <>
          <h1>Your order</h1>
          <p>
            It is <b>on its way</b>.<br />
            See you soon.
          </p>
          <ul>
            <li>Bread</li>
            <li>Tea</li>
          </ul>
          <ol>
            <li>Open</li>
            <li>Eat</li>
          </ol>
        </>,
      ),
    ).toBe("Your order\n\nIt is on its way.\nSee you soon.\n\n- Bread\n- Tea\n\n1. Open\n2. Eat\n");
  });

  it("writes the address behind the words of a link, once", async () => {
    expect(await text(<a href="https://a.example/orders/7?a=1&b=2">See your order</a>)).toBe(
      "See your order (https://a.example/orders/7?a=1&b=2)\n",
    );
    expect(await text(<a href="https://a.example/x">https://a.example/x</a>)).toBe(
      "https://a.example/x\n",
    );
    expect(await text(<a href="https://a.example">a.example</a>)).toBe("a.example\n");
    expect(await text(<a href="mailto:hello@a.example">hello@a.example</a>)).toBe(
      "hello@a.example\n",
    );
    expect(await text(<a href="mailto:hello@a.example">Write to us</a>)).toBe(
      "Write to us (hello@a.example)\n",
    );
  });

  it("has the words of a picture, and what a part says for itself", async () => {
    expect(
      await text(
        <>
          <a href="https://a.example/">
            <img src="https://a.example/a.png" alt="Alder Bakery" />
          </a>
          <div data-email-text="">hidden</div>
          <div data-email-text="Code: 123">1 2 3</div>
        </>,
      ),
    ).toBe("Alder Bakery (https://a.example/)\nCode: 123\n");
  });

  it("keeps the cells of a real table apart, and not those of the layout", async () => {
    const row = (
      <tbody>
        <tr>
          <td>Bread</td>
          <td>€4.20</td>
        </tr>
        <tr>
          <td>Tea</td>
          <td>€3.00</td>
        </tr>
      </tbody>
    );
    expect(await text(<table>{row}</table>)).toBe("Bread  €4.20\nTea  €3.00\n");
    expect(await text(<table role="presentation">{row}</table>)).toBe("Bread\n€4.20\nTea\n€3.00\n");
  });
});

describe("what it finds", () => {
  const problems = async (children: ReactElement | string, props?: object) =>
    (await send(children, props)).problems;

  it("is nothing in a sound mail, and then nothing is said", async () => {
    expect(await problems(<a href="https://a.example">Orders</a>)).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  it("is an address that leads nowhere outside your site", async () => {
    const found = await problems(
      <>
        <a href="/orders/7">Orders</a>
        <img src="logo.png" alt="Logo" />
        <a href="mailto:a@a.example">Mail</a>
        <a href="tel:+441632960000">Call</a>
      </>,
    );
    expect(found).toHaveLength(2);
    expect(found[0]).toContain('"/orders/7"');
    expect(found[1]).toContain('"logo.png"');
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("is a script in an address, which doesn't go into the mail", async () => {
    // Spaces and line breaks don't hide it from a browser.
    const sent = await send(<a {...{ href: " java\nscript:alert(1)" }}>Orders</a>);
    expect(sent.html).not.toMatch(/script:/);
    expect(sent.text).toBe("Orders\n");
  });

  it("is a picture without words, and one that is written into the mail", async () => {
    // biome-ignore lint/a11y/useAltText: that is what it looks for.
    const [first] = await problems(<img src="https://a.example/a.png" />);
    expect(first).toContain("alt");
    const [second] = await problems(<img src="data:image/png;base64,AAAA" alt="A" />);
    expect(second).toContain("Gmail");
  });

  it("is what a part says of itself", async () => {
    expect(await problems(<p data-email-problem="No way out.">A</p>)).toEqual(["No way out."]);
  });

  it("is a mail that Gmail would cut", async () => {
    const [found] = await problems("é".repeat(60_000));
    expect(found).toMatch(/1[12]\d kB/);
  });

  it("is a text that is hard to read, by day or by night", async () => {
    const found = await problems("A", { theme: { muted: "#bbbbbb" }, dark: { text: "#222222" } });
    expect(found).toHaveLength(2);
    expect(found[0]).toMatch(/^muted .*light/);
    expect(found[1]).toMatch(/^text .*dark/);
  });
});
