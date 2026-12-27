import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderEmail } from "../../lib/render-email.js";
import { EmailFoot } from "./email-foot.js";
import { EmailFrame } from "./email-frame.js";

const sender = { name: "Alder Bakery", address: "4 Mill Lane\nBrindlemoor BM2 7QX" };
const out = "https://alder.example/unsubscribe?id=7";
const send = (foot: ReactNode) =>
  renderEmail(
    <EmailFrame title="A" foot={foot}>
      Hello
    </EmailFrame>,
  );

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe("EmailFoot", () => {
  it("says who sent it and why, and has the way out, in the text version too", async () => {
    const { text, problems } = await send(
      <EmailFoot
        sender={sender}
        reason="You get this because you signed up on alder.example."
        unsubscribe={out}
        settings="https://alder.example/mails"
        links={[
          { label: "Help", href: "https://alder.example/help" },
          { label: "Read it in the browser", href: "https://alder.example/news/12" },
        ]}
      />,
    );
    expect(problems).toEqual([]);
    expect(text).toBe(
      [
        "Hello",
        "",
        "Help (https://alder.example/help) · Read it in the browser (https://alder.example/news/12)",
        "",
        "You get this because you signed up on alder.example.",
        "",
        `Unsubscribe (${out}) · Choose which mails you get (https://alder.example/mails)`,
        "",
        "Alder Bakery",
        "4 Mill Lane",
        "Brindlemoor BM2 7QX",
        "",
      ].join("\n"),
    );
  });

  it("asks for a way out of news, and not out of a mail about an order", async () => {
    expect((await send(<EmailFoot sender={sender} />)).problems[0]).toContain("unsubscribe");
    expect((await send(<EmailFoot sender={sender} kind="service" />)).problems).toEqual([]);
  });

  it("has words where the pictures of its links are blocked", () => {
    render(
      <EmailFoot
        sender={sender}
        kind="service"
        social={[
          {
            label: "Photos",
            href: "https://pictures.example/alder",
            icon: "https://a.example/p.png",
          },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Photos" })).toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveAttribute("alt", "Photos");
  });

  it("takes other words", () => {
    render(<EmailFoot sender={sender} unsubscribe={out} labels={{ unsubscribe: "Abbestellen" }} />);
    expect(screen.getByRole("link", { name: "Abbestellen" })).toHaveAttribute("href", out);
  });
});
