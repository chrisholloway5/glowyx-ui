import { describe, expect, it } from "vitest";
import { suggestEmail } from "./email-field-suggest.js";

describe("suggestEmail", () => {
  it.each([
    ["ada@gmial.com", "ada@gmail.com"],
    ["ada@gamil.com", "ada@gmail.com"],
    ["ada@gmal.com", "ada@gmail.com"],
    ["ada@gmaill.com", "ada@gmail.com"],
    ["ada@mgail.com", "ada@gmail.com"],
    ["ada@gmail.con", "ada@gmail.com"],
    ["ada@gmail.co", "ada@gmail.com"],
    ["ada@gmail.comm", "ada@gmail.com"],
    ["ada@gmail,com", "ada@gmail.com"],
    ["ada@gmail..com", "ada@gmail.com"],
    ["ada@gmail.com.", "ada@gmail.com"],
    ["ada@gmailcom", "ada@gmail.com"],
    ["ada@gmail", "ada@gmail.com"],
    ["ada@GMIAL.com", "ada@gmail.com"],
    ["ada@hotmial.com", "ada@hotmail.com"],
    ["ada@hotmail.cmo", "ada@hotmail.com"],
    ["ada@outlok.com", "ada@outlook.com"],
    ["ada@yaho.com", "ada@yahoo.com"],
    ["ada@yahoo.co.ku", "ada@yahoo.co.uk"],
    ["ada@iclould.com", "ada@icloud.com"],
    ["ada@protonmial.com", "ada@protonmail.com"],
    ["ada@protnmial.com", "ada@protonmail.com"],
    ["ada@web.d", "ada@web.de"],
    ["ada@gmx.ent", "ada@gmx.net"],
    ["Ada.L+news@gmial.com", "Ada.L+news@gmail.com"],
    ["jörg@gmial.com", "jörg@gmail.com"],
    ["mailto:ada@gmial.com", "ada@gmail.com"],
  ])("mends %s", (typed, meant) => {
    expect(suggestEmail(typed)).toBe(meant);
  });

  it.each([
    "ada@gmail.com",
    "ada@GMAIL.com",
    // Close to a large one, and real.
    "ada@mail.com",
    "ada@ymail.com",
    "ada@email.com",
    "ada@cloud.com",
    "ada@wahoo.com",
    "ada@mac.com",
    "ada@gmx.at",
    "ada@gmx.ch",
    "ada@gmx.com",
    "ada@web.dev",
    "ada@aon.at",
    "ada@yahoo.ca",
    "ada@yahoo.co.jp",
    "ada@hotmail.nl",
    "ada@hotmail.co.il",
    "ada@outlook.de",
    "ada@outlook.com.br",
    "ada@live.nl",
    "ada@pm.me",
    "ada@posteo.de",
    "ada@fastmail.com",
    "ada@hey.com",
    "ada@example.com",
    "ada@mail.gmail.example",
    // Not an address yet.
    "",
    "ada",
    "ada@",
    "@gmial.com",
    "ada@b@gmial.com",
    "ada and bob@gmial.com",
  ])("leaves %s alone", (typed) => {
    expect(suggestEmail(typed)).toBeNull();
  });

  it("knows the domains it is given, however they are written", () => {
    expect(suggestEmail("ada@exmaple.org", ["@Example.org"])).toBe("ada@example.org");
    expect(suggestEmail("ada@gmial.com", ["example.org"])).toBeNull();
    expect(suggestEmail("ada@gmial.com", [])).toBeNull();
  });

  it("takes the nearest, and the first of two that are as near", () => {
    expect(suggestEmail("ada@exampel.com", ["example.org", "example.com"])).toBe("ada@example.com");
    expect(suggestEmail("ada@gmx", ["gmx.net", "gmx.de"])).toBe("ada@gmx.net");
  });
});
