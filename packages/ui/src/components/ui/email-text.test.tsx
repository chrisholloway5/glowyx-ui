import { render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderEmail } from "../../lib/render-email.js";
import { EmailFrame, EmailSection } from "./email-frame.js";
import { EmailDivider, EmailHeading, EmailLink, EmailList, EmailText } from "./email-text.js";

const send = (children: ReactNode, props: object = {}) =>
  renderEmail(
    <EmailFrame title="A" mode="light" {...props}>
      <EmailSection>{children}</EmailSection>
    </EmailFrame>,
  );
const read = (html: string) => new DOMParser().parseFromString(html, "text/html").body;

describe("EmailHeading and EmailText", () => {
  it("are a real heading and a paragraph", () => {
    render(
      <>
        <EmailHeading>Your order</EmailHeading>
        <EmailHeading level={2}>What is in it</EmailHeading>
        <EmailText id="own">Bread</EmailText>
      </>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveStyle({ fontSize: "24px" });
    expect(screen.getByRole("heading", { level: 2 })).toHaveStyle({ fontSize: "18px" });
    expect(screen.getByText("Bread")).toHaveAttribute("id", "own");
  });

  it("make space by margins on themselves, which Outlook knows, and say font and colour each", async () => {
    const { html } = await send(
      <>
        <EmailHeading space={4}>A</EmailHeading>
        <EmailText>B</EmailText>
        <EmailText space={0} size="sm" tone="muted" align="end">
          C
        </EmailText>
      </>,
    );
    const [heading, first, last] = [...read(html).querySelectorAll("h1, p")].map(
      (element) => element.getAttribute("style") ?? "",
    );
    expect(heading).toContain("margin:0 0 4px");
    expect(first).toContain("margin:0 0 16px");
    expect(last).toContain("margin:0 0 0px;text-align:right");
    expect(last).toContain("color:#555b66");
    for (const style of [heading, first, last]) {
      expect(style).toMatch(/font-family:-apple-system.*font-size:\d+px;line-height:\d+px/);
      expect(style).toContain("word-break:break-word");
      expect(style).not.toContain("padding");
    }
  });
});

describe("EmailLink", () => {
  it("says its colour on the link and on its words, as some programs paint links blue", async () => {
    const { html, text } = await send(
      <EmailText>
        <EmailLink href="https://alder.example/orders/7">See your order</EmailLink>
      </EmailText>,
      { theme: { link: "#0a7a55" } },
    );
    const link = read(html).querySelector("a");
    expect(link?.getAttribute("style")).toContain("color:#0a7a55;text-decoration:underline");
    expect(link?.querySelector("span")?.getAttribute("style")).toBe("color:#0a7a55");
    expect(text).toBe("See your order (https://alder.example/orders/7)\n");
  });

  it("looks like the text around it when it is plain", () => {
    render(
      <EmailLink href="https://alder.example/" plain>
        Alder
      </EmailLink>,
    );
    expect(screen.getByRole("link", { name: "Alder" })).toHaveStyle({ textDecoration: "none" });
  });

  it("doesn't take an address that runs a script, and renderEmail says so", async () => {
    const link = <EmailLink href={["java", "script:alert(1)"].join("")}>Alder</EmailLink>;
    render(link);
    expect(screen.getByRole("link", { name: "Alder" })).not.toHaveAttribute("href");
    const { html, problems } = await send(link);
    expect(html).not.toContain("script:");
    expect(problems).toEqual([expect.stringContaining("runs a script")]);
  });
});

describe("EmailList", () => {
  it("is a real list, with points or with numbers", async () => {
    const steps = ["Open the app", <b key="b">Press Pay</b>, "Done"];
    const { container } = render(<EmailList items={steps} ordered />);
    expect(container.querySelector("ol")).toHaveStyle({ listStyleType: "decimal" });
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
    expect((await send(<EmailList items={steps} ordered />)).text).toBe(
      "1. Open the app\n2. Press Pay\n3. Done\n",
    );
  });

  it("has its signs on the side where reading begins", async () => {
    const list = <EmailList items={["A"]} />;
    expect((await send(list)).html).toContain("margin-left:24px");
    expect((await send(list, { dir: "rtl" })).html).toContain("margin-right:24px");
  });

  it("is not there when it has nothing", () => {
    const { container } = render(<EmailList items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("EmailDivider", () => {
  it("is a line for the eye, and dashes in the text version", async () => {
    const { html, text } = await send(
      <>
        <EmailText>A</EmailText>
        <EmailDivider />
        <EmailText>B</EmailText>
      </>,
    );
    expect(html).toContain("border-top:1px solid #dbdee3");
    expect(html).not.toContain("<hr");
    expect(text).toBe("A\n\n----------\n\nB\n");
  });

  it("warns nobody", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await send(<EmailDivider space={32} />)).problems).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
