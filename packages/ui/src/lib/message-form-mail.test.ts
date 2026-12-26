import { expect, it } from "vitest";
import { type MessageFormMail, messageFormMail } from "./message-form-mail.js";

const mail = (given: Partial<MessageFormMail>) => {
  const href = messageFormMail({
    to: "hello@example.com",
    subject: "Message",
    facts: [],
    text: "Good morning",
    cut: "[cut]",
    ...given,
  });
  const url = new URL(href);
  return {
    href,
    to: decodeURIComponent(url.pathname),
    subject: url.searchParams.get("subject"),
    body: url.searchParams.get("body"),
  };
};

it("holds the facts first and then the text", () => {
  expect(
    mail({
      subject: "An order & more",
      facts: [
        ["Name", "Ines Duarte"],
        ["Phone", "+351 912 345 678"],
      ],
      text: "Is it 50% off?\nInes",
    }),
  ).toMatchObject({
    to: "hello@example.com",
    subject: "An order & more",
    body: "Name: Ines Duarte\r\nPhone: +351 912 345 678\r\n\r\nIs it 50% off?\r\nInes",
  });
});

it("is an address in which nothing breaks out", () => {
  const { href, to } = mail({ to: "a+b@example.com?cc=eve@example.com", text: "'\"<b>&body=x#" });
  expect(to).toBe("a+b@example.com?cc=eve@example.com");
  expect(href).not.toMatch(/['"<>#\s]/);
  expect(href.split("?")).toHaveLength(2);
  expect(href.split("&")).toHaveLength(2);
});

it("leaves out what is empty", () => {
  expect(mail({ text: " " }).body).toBe("");
  expect(mail({ text: "", facts: [["Name", "Ines"]] }).body).toBe("Name: Ines");
});

for (const [name, word] of [
  ["English", "word "],
  ["Arabic", "كلمة "],
  ["emoji", "👩‍🚀 "],
  ["Chinese", "你好"],
  ["one endless word", "w"],
] as const) {
  it(`cuts a long text in ${name}, and says so`, () => {
    const text = word.repeat(2000);
    const { href, body } = mail({ facts: [["Name", "Ines"]], text });
    expect(href.length).toBeLessThanOrEqual(1800);
    expect(href.length).toBeGreaterThan(1500);
    const [, kept = "", note] = body?.split("\r\n\r\n") ?? [];
    expect(body).toMatch(/^Name: Ines\r\n\r\n/);
    expect(note).toBe("[cut]");
    expect(text.startsWith(kept)).toBe(true);
    // A word isn't cut through, and neither is the pair that an emoji is made of.
    if (word.endsWith(" ")) expect(kept.endsWith(word.trim())).toBe(true);
    expect(kept).not.toContain("\ufffd");
  });
}

it("takes facts that are too long themselves, and half an emoji", () => {
  const { href, body } = mail({ facts: [["Address", "word ".repeat(2000)]] });
  expect(href.length).toBeLessThanOrEqual(1800);
  expect(body).toMatch(/^Address: word .* word\r\n\r\n\[cut\]$/);
  expect(mail({ text: "broken \ud83d end" }).body).toBe("broken \ufffd end");
});
