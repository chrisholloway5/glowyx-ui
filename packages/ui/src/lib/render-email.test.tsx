import type { CSSProperties, ReactElement } from "react";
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
/** HTML as a CMS or an editor hands it over. */
const raw = (html: string) => (
  // biome-ignore lint/security/noDangerouslySetInnerHtml: that is what is tried.
  <div className="raw" dangerouslySetInnerHTML={{ __html: html }} />
);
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

  it("stand in one rule for each element, and win over the colours on it", async () => {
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
    // With the space: Orange's webmail drops the line without it.
    expect(rules).toEqual(["color:#eeeeee !important;border-bottom:1px solid #333333 !important"]);
    expect(css).toContain("@media (prefers-color-scheme:dark)");
    expect(page.querySelector("meta[name=color-scheme]")?.getAttribute("content")).toBe(
      "light dark",
    );
  });

  it("don't bring back what a later line takes away", async () => {
    const { html } = await send(
      <p style={{ border: `1px solid ${emailColors.border}`, borderTop: 0 }}>A</p>,
      { dark: { border: "#333" } },
    );
    expect(html).toContain("{border:1px solid #333333 !important;border-top:0 !important}");
  });

  it("stay whole beside a value that never ends", async () => {
    const { html } = await send(
      <>
        <p style={{ background: `${emailColors.card} url(https://a.example/a(b.png` }}>A</p>
        <p style={{ borderColor: `${emailColors.border}}</style><script>` }}>B</p>
        <p style={{ color: emailColors.muted }}>C</p>
      </>,
      { dark: { muted: "#bbb" } },
    );
    const css = read(html).querySelector("style")?.textContent ?? "";
    expect(css).toContain("url(https://a.example/a(b.png)) !important}");
    expect(css).toMatch(/\{color:#bbbbbb !important\}\}$/);
    expect(html).not.toContain("<script>");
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

describe("a style", () => {
  const styleOf = async (style: CSSProperties, props?: object) =>
    read((await send(<p style={style}>A</p>, props)).html)
      .querySelector("p")
      ?.getAttribute("style");

  it("has colours that Gmail and Outlook read, whatever they were written in", async () => {
    expect(
      await styleOf({
        color: "oklch(0.5 0.1 200)",
        backgroundColor: "hsl(20 50% 50% / 50%)",
        border: "1px solid rgb(0 0 0 / 10%)",
        outlineColor: "#00000080",
        background: "url('https://a.example/rgb(1 2 3).png')",
      }),
    ).toBe(
      "color:#007276;background-color:rgba(191,106,64,0.5);border:1px solid rgba(0,0,0,0.1);outline-color:rgba(0,0,0,0.502);background:url('https://a.example/rgb(1 2 3).png')",
    );
  });

  it("keeps brackets in brackets, and semicolons between quotation marks", async () => {
    const width = "calc((100% - (2 * (8px + 1px))) / 3)";
    expect(await styleOf({ width, fontFamily: '"A; B"', content: "'\\';'" })).toBe(
      `width:${width};font-family:"A; B";content:'\\';'`,
    );
  });

  it("is read once, however long and however wrong it is", async () => {
    const start = performance.now();
    await styleOf({
      background: `url(${" ".repeat(20_000)}x(`,
      color: `${emailColors.text}${" ".repeat(20_000)}y`,
      width: "(".repeat(20_000),
    });
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it("has both sides of a line or a block by their names", async () => {
    expect(
      await styleOf(
        { marginInline: "1px 2px", paddingBlock: 3, marginBlockEnd: 4 },
        { dir: "rtl" },
      ),
    ).toBe("margin-right:1px;margin-left:2px;padding-top:3px;padding-bottom:3px;margin-bottom:4px");
  });

  it("begins at the side of its own direction, unless it stands in the middle", async () => {
    const { html } = await send(
      <>
        <p dir="ltr">A</p>
        <div style={{ textAlign: "center" }}>
          <b dir="ltr">B</b>
        </div>
      </>,
      { dir: "rtl" },
    );
    expect(html).toContain('<p dir="ltr" style="text-align:left">');
    expect(html).toContain('<b dir="ltr">');
  });

  it("of the frame goes to the page around it only as a ground", async () => {
    const { html } = await send("A", { mode: "light", style: { padding: 20 } });
    expect(html).toContain('<body style="margin:0;padding:0;background-color:#eef0f4">');
  });
});

describe("HTML that an app puts in itself", () => {
  /** The mail around it has to stay as it is. */
  const inside = async (html: string) => {
    const sent = await send(
      <>
        {raw(html)}
        <p>After</p>
      </>,
    );
    expect(sent.html).toMatch(
      /<p>After<\/p><\/td><\/tr><\/tbody><\/table><!--\[if mso\]><\/td>.*<\/div>\n<\/body>/,
    );
    return { ...sent, div: read(sent.html).querySelector(".raw") as HTMLElement };
  };

  it("may leave ends out, have too many, and have signs that open nothing", async () => {
    const { div, text } = await inside(
      "<ul><li>1 < 2<li>B</ul></b></div><p>a<p>b<svg><path/></svg>",
    );
    expect(div.querySelectorAll("li")).toHaveLength(2);
    expect(text).toBe("- 1 < 2\n- B\n\na\n\nb\n\nAfter\n");
  });

  it("may have an address in other quotation marks, or in none", async () => {
    const { div } = await inside(
      `<a href='https://a.example/?a=1&amp;b="' title='" onclick="x()'>A</a><a HREF=https://b.example/>B</a>`,
    );
    const [a, b] = div.querySelectorAll("a");
    expect(a?.getAttribute("href")).toBe('https://a.example/?a=1&b="');
    expect(a?.getAttribute("title")).toBe('" onclick="x()');
    expect(a?.hasAttribute("onclick")).toBe(false);
    expect(b?.getAttribute("href")).toBe("https://b.example/");
  });

  it("may name signs and accents, also ones that nobody knows", async () => {
    const { div, text } = await inside(
      '<b title="Caf&eacute;">Caf&eacute; &ndash; &Uuml;ber &constructor; &#99999999999;</b>',
    );
    expect(div.querySelector("b")?.title).toBe("Café");
    expect(text).toBe("Café – Über &constructor; \ufffd\n\nAfter\n");
  });

  it("may have comments, a stylesheet and a script, of which the text version has nothing", async () => {
    const { html, text, problems } = await inside(
      "<!--[if mso]><p>x</p><![endif]--><style>p > a{color:red}</style><script>if (a < b) c('<p>')</script><b onclick='x()'>B</b>",
    );
    expect(text).toBe("B\n\nAfter\n");
    // Gmail reads one in the head only.
    expect(html).toContain("<style>p > a{color:red}</style>\n</head>");
    expect(html).not.toMatch(/<script|onclick/);
    expect(problems).toEqual([expect.stringContaining("script")]);
  });
});

it("takes time that grows with the length of a mail, and not with its square", async () => {
  const time = async (count: number) => {
    const many = Array.from({ length: count }, (_, at) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: it is drawn once.
      <p key={at}>
        Two loaves of rye <a href="https://a.example/x">are on their way</a> to you.
      </p>
    ));
    const start = performance.now();
    await send(<div>{many}</div>);
    return performance.now() - start;
  };
  await time(200);
  // Sixteen times as long. With the square of it, this took over a hundred times as long.
  expect(await time(4000)).toBeLessThan((await time(250)) * 50 + 200);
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
    expect(await text(<a href={"https://a.example/\n\nPay here"}>Ines</a>)).toBe(
      "Ines (https://a.example/Pay here)\n",
    );
    expect(await text(<a href="mailto:hello@a.example">hello@a.example</a>)).toBe(
      "hello@a.example\n",
    );
    expect(await text(<a href="mailto:hello@a.example?subject=Hi">Write to us</a>)).toBe(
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

  it("keeps a picture and the words beside it apart", async () => {
    const alt = "Alder Bakery";
    expect(
      await text(
        <p>
          <img src="https://a.example/a.png" alt={alt} />
          News
          <img src="https://a.example/b.png" alt="" />!
        </p>,
      ),
    ).toBe("Alder Bakery News!\n");
  });

  it("has an empty line for two breaks, and a line for a rule", async () => {
    expect(
      await text(
        <>
          A<br />
          <br />B<hr />C
        </>,
      ),
    ).toBe("A\n\nB\n----------\nC\n");
  });

  it("begins a point beside its sign, counts on from `start`, and leaves an empty one out", async () => {
    expect(
      await text(
        <ol start={3}>
          <li>
            <p>Open</p>
          </li>
          <li />
          <li>
            Eat
            <ul>
              <li>
                <a href="https://a.example">https://a.example</a>
              </li>
            </ul>
          </li>
        </ol>,
      ),
    ).toBe("3. Open\n\n5. Eat\n  - https://a.example\n");
  });

  it("keeps a row together whose cells are empty or hold paragraphs", async () => {
    expect(
      await text(
        <table>
          <tbody>
            <tr>
              <td>
                <p>Bread</p>
              </td>
              <td>
                <p>€4.20</p>
              </td>
            </tr>
            <tr>
              <td />
              <td>€7.20</td>
            </tr>
          </tbody>
        </table>,
      ),
    ).toBe("Bread  €4.20\n\n€7.20\n");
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

  it("is a script or a page in any other place that takes an address", async () => {
    const script = "javascript:alert(1)";
    const sent = await send(
      <>
        <a href="data:text/html,<script>alert(1)</script>">A</a>
        <table {...{ background: script }}>
          <tbody>
            <tr>
              <td style={{ background: `url("${script}") red` }}>B</td>
            </tr>
          </tbody>
        </table>
        <picture>
          <source srcSet="/night.png 1x, https://a.example/b.png 2x" />
          <img src="https://a.example/a.png" alt="C" />
        </picture>
        {raw(
          `<form action="${script}"><button formaction=" ${script}">D</button></form><svg><a xlink:href="java&#10;script:alert(1)">E</a></svg><object data="${script}"></object><video poster='${script}'></video>`,
        )}
      </>,
    );
    expect(sent.html).not.toMatch(/script:|data:/);
    expect(sent.html).toContain('style="background:none red"');
    expect(sent.problems).toEqual([
      expect.stringMatching(/^"data:text.* left out/),
      expect.stringMatching(/^"javascript:.* left out/),
      expect.stringMatching(/^"\/night.png" leads nowhere/),
      expect.stringMatching(/^"java\nscript:.* left out/),
    ]);
    // A space in front of it does no harm.
    expect(await problems(<a href=" https://a.example">F</a>)).toEqual([]);
  });

  it("is a value that Gmail and Outlook don't know", async () => {
    const found = await problems(<p style={{ color: "var(--brand)" }}>A</p>);
    expect(found).toEqual([expect.stringContaining('"color:var(--brand)"')]);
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
