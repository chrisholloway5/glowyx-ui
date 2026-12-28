// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { renderEmail } from "glowyx-ui";
import { afterEach, describe, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { EmailConfirm, type EmailConfirmProps } from "./email-confirm";
import * as data from "./email-confirm-data";

const change = { from: "mi…@lindgrove.example", to: "mira@harlow-post.example" };
const { labels } = data;
const others = [
  labels.code,
  labels.address,
  ...Object.entries(labels).flatMap(([name, words]) =>
    name.startsWith("change") && typeof words === "string" ? [words] : [],
  ),
];

testSectionContract(EmailConfirm, {
  landmark: "none",
  level: 1,
  looks: [{ code: null }, { href: null }, { change }],
  optional: { preview: null, unasked: null, reason: null, minutes: null, links: [], site: null },
  data,
  later: others,
});

afterEach(cleanup);
const show = (props: EmailConfirmProps = {}) => render(<EmailConfirm {...props} />).container;
const send = (props: EmailConfirmProps = {}) => renderEmail(<EmailConfirm {...props} />);
const button = () => screen.queryByRole("link", { name: "Confirm this address" });
const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
/** The rows with the two addresses, and not those that only place something. */
const facts = (mail: Element) =>
  [...mail.querySelectorAll("[data-slot=email-facts-fact]")].map((row) =>
    [...row.children].map((cell) => cell.textContent),
  );

describe("EmailConfirm", () => {
  it("has the button, the code in one piece, and how long both of them hold", () => {
    const mail = show();
    expect(button()?.getAttribute("href")).toBe(data.href);
    expect(mail.querySelector("[data-slot=email-code-signs]")?.textContent).toBe("482915");
    expect(mail.textContent).toContain("Or type this code into the page that asked for it");
    expect(mail.textContent).toContain("The button and the code work for 20 minutes.");
    // To copy, for whoever can't press the button.
    expect(screen.queryByRole("link", { name: data.href as string })).not.toBeNull();
  });

  it("speaks of the button alone where there is no code", () => {
    const mail = show({ code: null, minutes: 1440 });
    expect(mail.textContent).toContain("The button works for 24 hours.");
    expect(mail.textContent).not.toMatch(/code/i);
  });

  it("speaks of the code alone where there is no button", () => {
    const mail = show({ href: null, minutes: 1 });
    expect(button()).toBeNull();
    expect(mail.textContent).toContain("Type this code into the page that asked for it");
    expect(mail.textContent).toContain("The code works for 1 minute.");
    expect(mail.textContent).not.toMatch(/button/i);
  });

  it("names the old address and the new one for a change, with other words", () => {
    const mail = show({ change });
    expect(heading()).toBe("Confirm your new address");
    expect(facts(mail)).toEqual([
      ["Until now", change.from],
      ["From now on", change.to],
    ]);
    expect(mail.textContent).not.toMatch(/sign(ed)? up/);
  });

  it("takes your own words before those of a change", () => {
    show({ change, title: "Is this you?", preview: "Tell us." });
    expect(heading()).toBe("Is this you?");
  });

  it.each<[string, EmailConfirmProps]>([
    ["both", {}],
    ["the button alone", { code: null }],
    ["the code alone", { href: null }],
    ["a change", { change }],
    ["another language and direction", { lang: "ar", dir: "rtl" }],
  ])("is sent without a problem: %s", async (_, props) => {
    const { html, problems } = await send(props);
    expect(problems).toEqual([]);
    // Gmail cuts a mail off at 102 kB.
    expect(html.length).toBeLessThan(40_000);
  });

  it("says while you work on it that an email with neither can't be answered", async () => {
    const { problems } = await send({ href: null, code: null });
    expect(problems).toEqual([expect.stringContaining("neither a button nor a code")]);
  });

  it("keeps the code out of the line that a list of emails shows", async () => {
    const { html } = await send();
    const mail = new DOMParser().parseFromString(html, "text/html");
    const preview = mail.querySelector("[style*='display:none']")?.textContent ?? "";
    expect(preview).toContain("One step, and your Tolmere account is ready.");
    expect(preview).not.toContain("482915");
  });

  it("is a whole mail as text", async () => {
    const { text } = await send();
    expect(text).toMatchInlineSnapshot(`
      "Tolmere (https://tolmere.example/)

      Confirm your address

      You signed up for Tolmere with this address. Confirm that it is yours, and your account is ready.

      Confirm this address (https://tolmere.example/confirm?token=5f0c9a17e2b84d63)

      Or type this code into the page that asked for it

      482915

      @tolmere.example #482915

      The button and the code work for 20 minutes.

      You didn’t sign up? Then somebody has mistyped their address. Leave this email alone: nothing happens without you.

      Help (https://tolmere.example/help) · Privacy (https://tolmere.example/privacy)

      You get this email because this address was entered at tolmere.example.

      Tolmere Ltd
      4 Quay Row, Harlow
      "
    `);
  });
});
