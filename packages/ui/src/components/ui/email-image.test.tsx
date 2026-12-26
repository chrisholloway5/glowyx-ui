import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderEmail } from "../../lib/render-email.js";
import { EmailFrame } from "./email-frame.js";
import { EmailAvatarRow, EmailImage, EmailLogo } from "./email-image.js";

const send = (children: ReactNode, props: object = {}) =>
  renderEmail(
    <EmailFrame title="A" {...props}>
      {children}
    </EmailFrame>,
  );
const read = (html: string) => new DOMParser().parseFromString(html, "text/html");
const picture = {
  src: "https://alder.example/loaf.jpg",
  alt: "A loaf of rye",
  width: 544,
  height: 306,
};

describe("EmailImage", () => {
  it("says its size on the element, for programs without styles, and gets narrower with its column", async () => {
    const { html } = await send(<EmailImage {...picture} />);
    const img = read(html).querySelector("img");
    expect(img?.getAttribute("width")).toBe("544");
    expect(img?.getAttribute("height")).toBe("306");
    expect(img?.getAttribute("style")).toContain("width:100%;max-width:544px");
    expect(img?.getAttribute("style")).toContain("aspect-ratio:544 / 306");
  });

  it("has readable words in its place while it is blocked", async () => {
    const { html, text } = await send(<EmailImage {...picture} />, { mode: "light" });
    const style = read(html).querySelector("img")?.getAttribute("style");
    expect(style).toMatch(/color:#555b66;.*font-size:14px/);
    expect(style).toContain("background-color:#eef0f4");
    expect(text).toBe("A loaf of rye\n");
  });

  it("is a link that its words name, and decoration is none", async () => {
    render(<EmailImage {...picture} href="https://alder.example/rye" />);
    expect(screen.getByRole("link", { name: "A loaf of rye" })).toBeInTheDocument();
    const { html } = await send(
      <EmailImage {...picture} alt="" href="https://alder.example/rye" />,
    );
    expect(html).not.toContain("<a ");
  });

  it("shows another picture in the dark, and says its words once", async () => {
    const pair = <EmailImage {...picture} srcDark="https://alder.example/night.jpg" />;
    const { html, text } = await send(pair);
    const page = read(html);
    const [day, night] = [...page.querySelectorAll("img")];
    expect(day?.getAttribute("style")).toContain("display:inline-block");
    expect(night?.getAttribute("style")).toContain("display:none;mso-hide:all");
    const css = page.querySelector("style")?.textContent ?? "";
    const rules = (img?: Element) =>
      [...(img?.classList ?? [])].map((name) => css.split(`.${name}{`)[1]?.split("}")[0]);
    expect(rules(day)[0]).toContain("display:none !important");
    expect(rules(night)[0]).toContain("display:inline-block !important");
    expect(html).toContain("<!--[if !mso]><!--><img");
    expect(text).toBe("A loaf of rye\n");
    // Without a dark one there is no second picture, and with one mode only one of the two.
    expect((await send(<EmailImage {...picture} />)).html.match(/<img/g)).toHaveLength(1);
  });

  it("is told by renderEmail when it leads nowhere", async () => {
    const { problems } = await send(<EmailImage {...picture} src="/loaf.jpg" />);
    expect(problems).toEqual([expect.stringContaining('"/loaf.jpg"')]);
  });
});

describe("EmailLogo", () => {
  it("has the name in bold type where the picture is blocked, or where there is none", async () => {
    const { html } = await send(
      <>
        <EmailLogo name="Alder Bakery" src="https://alder.example/logo.png" height={32} />
        <EmailLogo name="Alder Bakery" href="https://alder.example/" />
      </>,
    );
    const page = read(html);
    expect(page.querySelector("img")?.getAttribute("style")).toMatch(
      /font-size:18px.*font-weight:600/,
    );
    expect(page.querySelector("a")?.textContent).toBe("Alder Bakery");
    expect(page.querySelector("a")?.closest("td")?.getAttribute("style")).toContain(
      "font-weight:600",
    );
  });
});

describe("EmailAvatarRow", () => {
  const people = [
    "Ines Marlow",
    "Marta Quill",
    "Jonas Reed",
    "Ola Berg",
    "Pia Lund",
    "Sam Ito",
  ].map((name) => ({ name }));

  it("draws initials for whoever has no picture, by the whole name for a screen reader", () => {
    render(
      <EmailAvatarRow
        people={[{ name: "Ines Marlow", src: "https://a.example/i.jpg" }, ...people.slice(1, 2)]}
      />,
    );
    expect(screen.getByRole("img", { name: "Ines Marlow" })).toHaveAttribute("width", "36");
    expect(screen.getByRole("img", { name: "Marta Quill" })).toHaveTextContent("MQ");
  });

  it("counts those who have no room, but never a single one", async () => {
    const { container, rerender } = render(<EmailAvatarRow people={people} />);
    expect(container).toHaveTextContent("+2");
    expect(screen.getByRole("img", { name: "and 2 more" })).toBeInTheDocument();
    rerender(<EmailAvatarRow people={people.slice(0, 5)} />);
    expect(container).not.toHaveTextContent("+");
    expect((await send(<EmailAvatarRow people={people} />)).text).toBe(
      "Ines Marlow, Marta Quill, Jonas Reed, Ola Berg, and 2 more\n",
    );
    rerender(<EmailAvatarRow people={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
