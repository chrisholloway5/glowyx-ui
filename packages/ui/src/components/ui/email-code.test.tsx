import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderEmail } from "../../lib/render-email.js";
import { EmailCode } from "./email-code.js";
import { EmailFrame } from "./email-frame.js";

const send = (children: ReactNode) =>
  renderEmail(<EmailFrame title="Your code">{children}</EmailFrame>);
const code = (name = "4 8 1 9 2 0") => screen.getByRole("group", { name });

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe("EmailCode", () => {
  it("looks spaced and is one piece, so a copy of it has no spaces", () => {
    render(<EmailCode code="481920" />);
    expect(code().textContent).toBe("481920");
    const groups = code().querySelectorAll("[data-slot=email-code-group]");
    expect([...groups].map((group) => group.textContent)).toEqual(["481", "920"]);
    expect(groups[0]).toHaveStyle({ marginInlineEnd: "8px" });
    expect(groups[1]).not.toHaveStyle({ marginInlineEnd: "8px" });
    expect(code().parentElement).toHaveStyle({ letterSpacing: "4px" });
  });

  it("is read sign by sign, behind what it is", () => {
    render(<EmailCode code="B7K-22" label="Code to sign in" groups={0} />);
    const signs = code("B 7 K - 2 2");
    expect(
      screen.getByText("Code to sign in").compareDocumentPosition(signs) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(signs.querySelectorAll("[data-slot=email-code-group]")).toHaveLength(1);
  });

  it("ends its text version with the line that phones look for", async () => {
    const { text, html, problems } = await send(
      <EmailCode code="481920" minutes={10} note="We never ask you for it." site="tern.example" />,
    );
    expect(problems).toEqual([]);
    expect(text).toBe(
      [
        "Your code",
        "",
        "481920",
        "",
        "It holds for 10 minutes.",
        "We never ask you for it.",
        "",
        "@tern.example #481920",
        "",
      ].join("\n"),
    );
    expect(html).not.toContain("@tern.example");
  });

  it("keeps signs that mean something in HTML, on the page and in the text", async () => {
    const odd = `<b>&"'`;
    const { text, html } = await send(<EmailCode code={odd} groups={3} site="tern.example" />);
    expect(text).toContain(`\n${odd}\n`);
    expect(text).toContain(`@tern.example #${odd}\n`);
    expect(html).not.toContain("<b>");
    const page = new DOMParser().parseFromString(html, "text/html");
    const signs = page.querySelector("[role=group]");
    expect(signs?.textContent).toBe(odd);
    expect(signs?.getAttribute("aria-label")).toBe(Array.from(odd).join(" "));
  });

  it("isn't in the first words of the mail unless it is told to be", async () => {
    /** What a list of mails finds: words with all that is hidden in the mail, 150 signs of it. */
    const listed = async (preview?: "shown") => {
      const { html } = await send(<EmailCode code="481920" preview={preview} />);
      const words = html
        .slice(html.indexOf("<body"))
        .replace(/<!--.*?-->|<[^>]*>/gs, "")
        .replace(/&nbsp;/g, "\u00a0")
        .replace(/\n/g, "");
      return words.slice(0, 150);
    };
    expect(await listed()).toContain("Your code");
    expect(await listed()).not.toContain("481");
    expect(await listed("shown")).toBe("Your code481920");
  });

  it("says one minute, and speaks another language", () => {
    const { rerender } = render(<EmailCode code="4819" minutes={1} />);
    expect(screen.getByText("It holds for 1 minute.")).toBeInTheDocument();
    rerender(
      <EmailCode code="4819" minutes={5} labels={{ minutes: (n) => `Gilt ${n} Minuten.` }} />,
    );
    expect(screen.getByText("Gilt 5 Minuten.")).toBeInTheDocument();
  });

  it("asks for a code without spaces", async () => {
    const { problems } = await send(<EmailCode code="481 920" />);
    expect(problems.join()).toContain("has a space in it");
  });
});
