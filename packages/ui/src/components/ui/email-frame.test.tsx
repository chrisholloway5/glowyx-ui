import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderEmail } from "../../lib/render-email.js";
import { EmailFrame, EmailPreviewText, EmailSection } from "./email-frame.js";

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

const styles = (html: string) =>
  [...new DOMParser().parseFromString(html, "text/html").body.querySelectorAll("[style]")]
    .map((element) => element.getAttribute("style"))
    .join("\n");

describe("EmailFrame", () => {
  it("uses tables for its layout that a screen reader doesn't call tables", () => {
    const { container } = render(
      <EmailFrame title="Welcome" lang="de">
        <EmailSection>Hallo</EmailSection>
      </EmailFrame>,
    );
    expect(screen.queryByRole("table")).toBeNull();
    expect(container.querySelectorAll("table").length).toBeGreaterThan(1);
    expect(container.firstElementChild?.getAttribute("lang")).toBe("de");
  });

  it("writes every colour as hex, since a mail program may not know oklch", async () => {
    const { html } = await renderEmail(
      <EmailFrame title="A" theme={{ card: "oklch(1 0 0)", text: "rgb(10 20 30)" }} mode="light">
        A
      </EmailFrame>,
    );
    expect(html).toContain("#ffffff");
    expect(html).not.toMatch(/oklch|rgb\(/);
  });

  it("refuses a value that is no colour, says so, and takes its own", async () => {
    const { html } = await renderEmail(
      <EmailFrame
        title="A"
        mode="light"
        theme={{ background: "red;}</style><script>", card: "var(--card)" }}
      >
        A
      </EmailFrame>,
    );
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("var(");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"var(--card)"'));
  });

  it("takes the main colour, the corners and the font of the light theme into the dark one", async () => {
    const theme = { primary: "#0a7a55", primaryText: "#ffffff", radius: 4 };
    const { container } = render(
      <EmailFrame title="A" mode="dark" theme={theme}>
        A
      </EmailFrame>,
    );
    const { style } = container.firstElementChild as HTMLElement;
    expect(style.getPropertyValue("--glowyx-email-primary")).toBe("#0a7a55");
    expect(style.getPropertyValue("--glowyx-email-radius")).toBe("4px");
    expect(style.getPropertyValue("--glowyx-email-card")).not.toBe("#ffffff");
  });

  it("follows the mode of the page it is shown on, unless it has one of its own", () => {
    const { container, rerender } = render(<EmailFrame title="A">A</EmailFrame>);
    const card = () =>
      (container.firstElementChild as HTMLElement).style.getPropertyValue("--glowyx-email-card");
    expect(card()).toMatch(
      /^var\(--glowyx-if-light, #ffffff\) var\(--glowyx-if-dark, #[0-9a-f]{6}\)$/,
    );
    rerender(
      <EmailFrame title="A" mode="light">
        A
      </EmailFrame>,
    );
    expect(card()).toBe("#ffffff");
  });

  it("has a card on a ground, or one plain ground", async () => {
    const theme = { background: "#eeeeee", card: "#ffffff" };
    const draw = async (variant: "card" | "plain") =>
      styles(
        (
          await renderEmail(
            <EmailFrame title="A" mode="light" variant={variant} theme={theme}>
              A
            </EmailFrame>,
          )
        ).html,
      );
    expect(await draw("card")).toContain("#eeeeee");
    expect(await draw("plain")).not.toContain("#eeeeee");
  });
});

describe("EmailPreviewText", () => {
  it("is in the mail but not in sight, not read out and not in the text version", async () => {
    const mail = (
      <EmailFrame title="Your order" preview="It arrives on Friday.">
        <EmailSection>Hello</EmailSection>
      </EmailFrame>
    );
    const { container } = render(mail);
    expect(screen.getByText(/It arrives on Friday/)).not.toBeVisible();
    // Nothing else may follow it in the list of mails, so signs without a width fill the line.
    expect(container.textContent?.indexOf("Hello")).toBeGreaterThan(140);
    const { html, text } = await renderEmail(mail);
    expect(html.indexOf("It arrives on Friday.")).toBeLessThan(html.indexOf("<table"));
    expect(html).toMatch(/display:none[^"]*mso-hide:all/);
    expect(text).toBe("Hello\n");
  });

  it("can stand by itself", () => {
    const { container } = render(<EmailPreviewText>Soon</EmailPreviewText>);
    expect(container.firstElementChild).not.toBeVisible();
  });
});

describe("EmailSection", () => {
  it("has a tone and a space of its own", async () => {
    const { html } = await renderEmail(
      <EmailFrame title="A" mode="light" theme={{ background: "#eeeeee" }} variant="plain">
        <EmailSection tone="muted" padding="none" id="own">
          A
        </EmailSection>
      </EmailFrame>,
    );
    expect(html).toContain('id="own"');
    expect(styles(html)).toMatch(/padding:0;background-color:#eeeeee/);
  });
});
