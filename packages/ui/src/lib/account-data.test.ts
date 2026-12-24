import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { personById } from "../components/ui/sample-people.js";
import {
  sampleAccount,
  sampleInvitations,
  sampleInvoices,
  sampleKeys,
  sampleMembers,
  sampleNewKey,
  samplePasskeys,
  samplePlans,
  sampleRoles,
  sampleSessions,
  sampleSubscription,
  sampleWorkspace,
} from "./account-data.js";
import { isPlainDate } from "./date-utils.js";
import { multiplyMoney, sumMoney } from "./money.js";
import { priceFor } from "./pricing-math.js";
import { sampleNow } from "./sample-series.js";

const everything = {
  sampleAccount,
  sampleInvitations,
  sampleInvoices,
  sampleKeys,
  sampleMembers,
  sampleNewKey,
  samplePasskeys,
  samplePlans,
  sampleRoles,
  sampleSessions,
  sampleSubscription,
  sampleWorkspace,
};
const text = JSON.stringify(everything);
const now = Date.parse(sampleNow);
const DAY = 86_400_000;
const memberIds = sampleMembers.map(({ id }) => id);
const roleIds = sampleRoles.map(({ id }) => id);

describe("the people", () => {
  it("are nine of Sample People, with one owner, who is signed in", () => {
    expect(sampleMembers).toHaveLength(9);
    expect(new Set(memberIds).size).toBe(9);
    for (const { id, name, email } of sampleMembers) {
      expect(personById(id)).toMatchObject({ name, email });
    }
    const owners = sampleMembers.filter(({ role }) => role === "owner");
    expect(owners).toHaveLength(1);
    const { id, name, email } = sampleAccount;
    expect(owners[0]).toMatchObject({ id, name, email });
  });

  it("have the names that break a layout, and each kind of visit", () => {
    const names = sampleMembers.map(({ name }) => name);
    expect(Math.max(...names.map(({ length }) => length))).toBe(34);
    expect(names.some((name) => !name.includes(" "))).toBe(true);
    expect(memberIds.some((id) => personById(id)?.nativeName)).toBe(true);
    expect(sampleMembers.filter(({ status }) => status === "suspended")).toHaveLength(1);
    expect(sampleMembers.filter(({ lastActiveAt }) => !lastActiveAt)).toHaveLength(1);
  });

  it("are named by ids that exist, wherever they are named", () => {
    for (const { role } of [...sampleMembers, ...sampleInvitations])
      expect(roleIds).toContain(role);
    for (const { invitedBy } of sampleInvitations) expect(memberIds).toContain(invitedBy);
    for (const { createdBy } of sampleKeys) expect(memberIds).toContain(createdBy);
    const members = sampleMembers.map(({ email }) => email);
    for (const { email } of sampleInvitations) expect(members).not.toContain(email);
  });
});

describe("the bills", () => {
  it("have a seat for each member who was let in", () => {
    const paid = sampleMembers.filter(({ status }) => status !== "invited");
    expect(paid).toHaveLength(sampleSubscription.seats);
    expect(sampleInvoices[0]?.lines?.[0]?.quantity).toBe(sampleSubscription.seats);
  });

  it("add up, and the newest is what the subscription costs", () => {
    for (const { amount, currency, lines } of sampleInvoices) {
      const sums = (lines ?? []).map((line) =>
        multiplyMoney(line.unitAmount, line.quantity, currency),
      );
      expect(sumMoney(sums, currency)).toBe(amount);
      expect(Number(amount)).toBeGreaterThan(0);
    }
    const { plan, period, seats } = sampleSubscription;
    expect(sampleInvoices[0]?.amount).toBe(priceFor(plan, period, { quantity: seats })?.total);
    expect(sampleInvoices[0]?.amount).toBe("108.00");
    expect(samplePlans).toContain(plan);
  });

  it("are fourteen, the newest first, one open, one failed and one paid back", () => {
    expect(sampleInvoices).toHaveLength(14);
    const dates = sampleInvoices.map(({ date }) => date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(dates.every(isPlainDate)).toBe(true);
    const states = sampleInvoices.map(({ status }) => status);
    expect(states.filter((state) => state !== "paid").sort()).toEqual([
      "failed",
      "open",
      "refunded",
    ]);
    expect(states[0]).toBe("open");
  });
});

describe("the times", () => {
  it("are whole moments, and what has happened lies before the samples' now", () => {
    const moments = [...text.matchAll(/"(\w+At)":"([^"]+)"/g)];
    expect(moments.length).toBeGreaterThan(30);
    for (const [, key, moment = ""] of moments) {
      expect(moment).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
      if (key !== "expiresAt" && key !== "renewsAt") expect(Date.parse(moment)).toBeLessThan(now);
    }
  });

  it("bring the cases that a page has to show", () => {
    const left = (moment = "") => (Date.parse(moment) - now) / DAY;
    expect(sampleInvitations.map(({ expiresAt }) => left(expiresAt) > 0)).toEqual([true, false]);
    expect(sampleKeys.filter(({ expiresAt }) => expiresAt && left(expiresAt) < 7)).toHaveLength(1);
    expect(sampleKeys.filter(({ expiresAt }) => !expiresAt)).toHaveLength(1);
    expect(sampleKeys.filter(({ lastUsedAt }) => !lastUsedAt)).toHaveLength(1);
    expect(sampleSessions.filter(({ current }) => current)).toEqual([sampleSessions[0]]);
    expect(left(sampleSessions.at(-1)?.lastActiveAt)).toBeLessThan(-90);
  });
});

describe("nothing real", () => {
  it("has mail for example.com alone", () => {
    const addresses = text.match(/[^\s"]+@[^\s"]+/g) ?? [];
    expect(addresses.length).toBeGreaterThan(10);
    for (const address of addresses) expect(address).toMatch(/@example\.com$/);
  });

  it("has network addresses from the ranges for documentation alone", () => {
    for (const { address } of sampleSessions) {
      expect(address).toMatch(/^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d{1,3}$|^2001:db8:/);
    }
  });

  it("has no key that a scanner of secrets stops at", () => {
    const source = readFileSync(join(import.meta.dirname, "account-data.ts"), "utf8");
    // The forms that providers use, and what a scanner takes for a key of anybody: a name such as
    // "key" or "token", then a long text without a space, in which no letter is common.
    const known =
      /\b(sk|pk|rk)_(live|test)_|\bgh[opsur]_|github_pat_|\bAKIA|\bxox[abprs]-|\bAIza|\bglpat-|\beyJ[\w-]+\.|-----BEGIN|\bSG\.|\bnpm_/;
    const anybodys =
      /(?:access|auth|api|credential|key|passwd|password|secret|token)[\w .-]{0,20}["'\s]{0,3}[:=]["'`\s=]{0,5}([\w.=${}-]{10,150})/gi;
    const surprise = (value: string) => {
      const counts = new Map<string, number>();
      for (const letter of value) counts.set(letter, (counts.get(letter) ?? 0) + 1);
      return [...counts.values()].reduce((sum, count) => {
        const share = count / value.length;
        return sum - share * Math.log2(share);
      }, 0);
    };
    for (const place of [source, text]) {
      expect(place).not.toMatch(known);
      const found = [...place.matchAll(anybodys)].map(([, value = ""]) => value);
      expect(found.filter((value) => surprise(value) >= 3.5)).toEqual([]);
    }
    expect(sampleNewKey.startsWith(sampleKeys.at(-1)?.starts ?? "-")).toBe(true);
    expect(sampleNewKey.endsWith(sampleKeys.at(-1)?.ends ?? "-")).toBe(true);
    expect(surprise(sampleNewKey)).toBeLessThan(3.5);
  });
});
