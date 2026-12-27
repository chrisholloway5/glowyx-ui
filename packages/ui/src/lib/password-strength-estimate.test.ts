import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  estimatePassword,
  type PasswordEstimate,
  type PasswordStrengthRule,
  type PasswordWeakness,
  passwordRule,
} from "./password-strength-estimate.js";

const score = (password: string, context?: string[]) => estimatePassword(password, context).score;

describe("estimatePassword", () => {
  it("can be called on a server: it is no client file, and imports nothing", () => {
    const source = readFileSync(join(import.meta.dirname, "password-strength-estimate.ts"), "utf8");
    expect(source).not.toMatch(/^("use client"|import )/m);
  });

  it.each([
    "Password1!",
    "P@ssw0rd",
    "p4$$w0rd123",
    "Qwerty123!",
    "Summer2024!",
    "Welcome1",
    "Admin123$",
    "iloveyou2",
    "1qaz2wsx",
    "Drag0n!!!",
  ])("isn't taken in by the capital, the digit and the sign of %s", (password) => {
    expect(score(password)).toBeLessThanOrEqual(1);
  });

  it.each([
    "a".repeat(40),
    "abcabcabcabcabcabc",
    "12345678901234567890",
    "98765432109876543210",
    "abcdefghijklmnopqrstuvwxyz",
    "a1b2c3d4e5f6g7h8",
    "qwertyuiopasdfghjklzxcvbnm",
    "passwordpasswordpassword",
    "24.12.1990",
    "1990-12-24",
  ])("sees nothing new in the length of %s", (password) => {
    expect(score(password)).toBeLessThanOrEqual(1);
  });

  it.each([
    "correct horse battery staple",
    "my dog eats shoes",
    "BowlLampRiverStone",
    "xK7-qp2mZ9tB",
    "hufgyz-7cUjqa-bowkyx",
    "мой кот любит рыбу",
    "我的猫喜欢吃鱼",
  ])("calls %s strong", (password) => {
    expect(estimatePassword(password)).toEqual({ score: 4 });
  });

  it("is in between for what is in between", () => {
    expect(score("a")).toBe(0);
    expect(score("kitchen")).toBe(1);
    expect(score("blue carpet")).toBe(2);
    expect(score("bowl lamp river")).toBe(3);
  });

  it("counts for little what others know about somebody", () => {
    expect(score("InesDuarte1990")).toBeGreaterThan(1);
    expect(score("InesDuarte1990", ["Ines Duarte"])).toBeLessThanOrEqual(1);
    expect(score("duarte.ines.duarte", ["ines.duarte@example.com"])).toBeLessThanOrEqual(1);
    // Written another way it is still the same name.
    expect(score("1nesDu@rte", ["Inês Duarte"])).toBe(0);
    expect(estimatePassword("InesDuarte", ["Ines Duarte"]).weakness).toBe("personal");
    // Too short to mean anything, or nothing at all.
    expect(score("correct horse battery staple", ["", " ", "a", "ho"])).toBe(4);
  });

  it.each<[PasswordWeakness, string]>([
    ["short", "kitchen"],
    ["common", "sunshine7"],
    ["repeat", "tototototo"],
    ["sequence", "abcdefgh"],
    ["keyboard", "asdfghjk"],
    ["date", "24121990"],
  ])("says what is wrong: %s", (weakness, password) => {
    const estimate = estimatePassword(password);
    expect(estimate.weakness).toBe(weakness);
    expect(estimate.advice).toMatch(/^[A-Z].*\.$/);
    // With the level before it, one line of a phone.
    expect(estimate.advice?.length).toBeLessThanOrEqual(34);
    expect(estimate.advice).not.toContain(password);
  });

  it("takes whatever is typed or pasted", () => {
    for (const odd of [
      "",
      "\0",
      "\n\n",
      "🙂",
      "🙂🙂🙂🙂🙂🙂",
      "\ud800",
      "İıſ",
      "e\u0301",
      "\u202e",
      "((((",
      "\\1",
    ]) {
      expect(estimatePassword(odd).score, JSON.stringify(odd)).toBeLessThan(4);
    }
    expect(score("the river is wide ".repeat(50_000))).toBe(4);
    expect(score("ab".repeat(500_000))).toBeLessThanOrEqual(1);
  });
});

describe("passwordRule", () => {
  const long = "bowl lamp river stone";

  it("asks for 15 characters, or for 8 beside a second factor", () => {
    expect(passwordRule()("bowl lamp")).toBe("Make it at least 15 characters long.");
    expect(passwordRule()(long)).toBeNull();
    expect(passwordRule(2, { mfa: true })("bowl")).toBe("Make it at least 8 characters long.");
    expect(passwordRule(2, { mfa: true })("bowl lamp river")).toBeNull();
    expect(passwordRule(2, { minLength: 12 })("bowl lamp")).toBe(
      "Make it at least 12 characters long.",
    );
    // As people count: a face is one character.
    expect(passwordRule(0, { minLength: 2 })("🙂")).not.toBeNull();
  });

  it("leaves an empty field to required", () => {
    expect(passwordRule()("")).toBeNull();
    expect(passwordRule()(null)).toBeNull();
  });

  it("refuses what is easy to guess", () => {
    const refusal = "This password is easy to guess.";
    expect(passwordRule()("passwordpassword")).toBe(refusal);
    expect(passwordRule(0)("passwordpassword")).toBeNull();
    expect(passwordRule(2)("Ines Duarte 1990")).toBeNull();
    expect(passwordRule(2, { context: ["Ines Duarte"] })("Ines Duarte 1990")).toBe(refusal);
  });

  it("checks the rules of a policy too", () => {
    const rules: PasswordStrengthRule[] = [
      { id: "digit", label: "A digit", test: (password) => /\d/.test(password) },
    ];
    expect(passwordRule(2, { rules })(long)).toBe("Still missing: A digit");
    expect(passwordRule(2, { rules })(`${long} 7`)).toBeNull();
  });

  it("asks a judge of yours, who may take a while", async () => {
    const estimate = vi.fn(async () => ({ score: 1 as const, advice: "Known from a leak." }));
    const messages = { weak: ({ advice = "" }: PasswordEstimate) => `Take another. ${advice}` };
    await expect(passwordRule(2, { estimate, context: ["ines"], messages })(long)).resolves.toBe(
      "Take another. Known from a leak.",
    );
    expect(estimate).toHaveBeenCalledWith(long, ["ines"]);
    expect(passwordRule(2, { estimate: () => ({ score: 1 as const }) })(long)).toMatch(
      /easy to guess/,
    );
    // A dictionary that couldn't be loaded keeps nobody out.
    const offline = async () => Promise.reject(new Error("offline"));
    await expect(passwordRule(2, { estimate: offline })(long)).resolves.toBeNull();
    await expect(passwordRule(2, { estimate: offline })("passwordpassword")).resolves.toMatch(
      /easy to guess/,
    );
  });

  it("speaks another language", () => {
    const rule = passwordRule(2, {
      messages: {
        length: (min) => `Mindestens ${min} Zeichen.`,
        weak: ({ weakness }) => `Zu leicht: ${weakness}`,
      },
    });
    expect(rule("kurz")).toBe("Mindestens 15 Zeichen.");
    expect(rule("passwordpassword")).toBe("Zu leicht: common");
  });
});
