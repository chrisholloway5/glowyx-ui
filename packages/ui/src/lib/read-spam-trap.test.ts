import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readSpamTrap, SPAM_TRAP_NAME, spamTrapTimeName } from "./read-spam-trap.js";

/** What a form sends: the trap, the milliseconds it took, and a field of its own. */
function sent(trap: string, time: string, name = SPAM_TRAP_NAME) {
  const data = new FormData();
  data.set("email", "ines@example.com");
  data.set(name, trap);
  data.set(spamTrapTimeName(name), time);
  return data;
}

const human = { verdict: "human", reasons: [] };

describe("readSpamTrap", () => {
  it("trusts an empty trap that took its time", () => {
    expect(readSpamTrap(sent("", "8200"))).toEqual(human);
  });

  it("can be called on a server: it is no client file, and imports nothing", () => {
    const source = readFileSync(join(import.meta.dirname, "read-spam-trap.ts"), "utf8");
    expect(source).not.toMatch(/^("use client"|import )/m);
  });

  it("suspects a filled trap", () => {
    const verdict = { verdict: "suspect", reasons: ["filled"] };
    expect(readSpamTrap(sent("Buy now", "8200"))).toEqual(verdict);
    expect(readSpamTrap(sent(" ", "8200"))).toEqual(verdict);
  });

  it("suspects what was sent within three seconds", () => {
    expect(readSpamTrap(sent("", "2999"))).toEqual({ verdict: "suspect", reasons: ["too-fast"] });
    expect(readSpamTrap(sent("", "0"))).toEqual({ verdict: "suspect", reasons: ["too-fast"] });
    expect(readSpamTrap(sent("", "3000"))).toEqual(human);
  });

  it("takes another time, and none", () => {
    expect(readSpamTrap(sent("", "3000"), { minSeconds: 5 }).reasons).toEqual(["too-fast"]);
    expect(readSpamTrap(sent("", "0"), { minSeconds: 0 })).toEqual(human);
  });

  it("says when no script ran, and doesn't hold it against anybody", () => {
    expect(readSpamTrap(sent("", ""))).toEqual({ verdict: "human", reasons: ["no-script"] });
    expect(readSpamTrap({ [SPAM_TRAP_NAME]: "" })).toEqual({
      verdict: "human",
      reasons: ["no-script"],
    });
  });

  it("gives two reasons when there are two", () => {
    expect(readSpamTrap(sent("Buy now", "40")).reasons).toEqual(["filled", "too-fast"]);
    expect(readSpamTrap(sent("Buy now", ""))).toEqual({
      verdict: "suspect",
      reasons: ["filled", "no-script"],
    });
  });

  it("suspects a text in the field for the time, which only our script writes to", () => {
    for (const time of ["Buy now", "-5000", "8.2", "http://example.com"]) {
      expect(readSpamTrap(sent("", time)), time).toEqual({
        verdict: "suspect",
        reasons: ["filled", "no-script"],
      });
    }
  });

  it("takes a form without a trap for a person's", () => {
    expect(readSpamTrap(new FormData())).toEqual(human);
    expect(readSpamTrap({ email: "ines@example.com" })).toEqual(human);
    expect(readSpamTrap(sent("Buy now", "40"), { name: "another" })).toEqual(human);
  });

  it("reads a trap with a name of its own", () => {
    expect(readSpamTrap(sent("Buy now", "8200", "notes_9"), { name: "notes_9" }).reasons).toEqual([
      "filled",
    ]);
  });

  it("reads the body of a request in other forms", () => {
    const time = spamTrapTimeName(SPAM_TRAP_NAME);
    expect(
      readSpamTrap(new URLSearchParams({ [SPAM_TRAP_NAME]: "", [time]: "40" })).reasons,
    ).toEqual(["too-fast"]);
    // Parsed from JSON, and a parser's list of a field that came twice.
    expect(readSpamTrap({ [SPAM_TRAP_NAME]: "", [time]: 8200 })).toEqual(human);
    expect(readSpamTrap({ [SPAM_TRAP_NAME]: ["", "Buy now"], [time]: ["8200", ""] })).toEqual({
      verdict: "suspect",
      reasons: ["filled"],
    });
  });

  it("never throws, whatever a robot sends", () => {
    const time = spamTrapTimeName(SPAM_TRAP_NAME);
    // Parsers make such an object of "more_details_2[a]=1". It can't be turned into a text.
    const bare = Object.assign(Object.create(null), { a: "1" });
    const bodies: unknown[] = [null, undefined, "text", 7, [], { getAll: "x" }];
    for (const body of bodies) expect(readSpamTrap(body as FormData)).toEqual(human);
    expect(readSpamTrap({ [SPAM_TRAP_NAME]: bare, [time]: bare }).verdict).toBe("suspect");
    expect(readSpamTrap({ [SPAM_TRAP_NAME]: "", [time]: { a: "1" } }).verdict).toBe("suspect");
    expect(readSpamTrap({ [SPAM_TRAP_NAME]: "", [time]: [bare, null] }).verdict).toBe("suspect");
  });
});
