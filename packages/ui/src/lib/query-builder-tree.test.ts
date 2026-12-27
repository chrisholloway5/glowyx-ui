import { describe, expect, it } from "vitest";
import {
  addToQuery,
  copyInQuery,
  findInQuery,
  groupInQuery,
  isQueryGroup,
  moveInQuery,
  newQueryRule,
  queryIds,
  queryPlaces,
  queryRuleWithField,
  queryRuleWithOperator,
  removeFromQuery,
  replaceInQuery,
  ungroupInQuery,
} from "./query-builder-tree.js";
import type { QueryCondition, QueryField, QueryNode } from "./query-conditions.js";

const rule = (id: string): QueryCondition => ({ id, field: "name", operator: "is", value: id });
const group = (id: string, ...rules: QueryNode["rules"]): QueryNode => ({
  id,
  combinator: "or",
  rules,
});
/** a, (b, (c), d), e */
const query: QueryNode = {
  ...group("root", rule("a"), group("G", rule("b"), group("H", rule("c")), rule("d")), rule("e")),
  combinator: "and",
};

/** The query as a text: `a (b (c) d) e`. */
const drawn = ({ rules }: QueryNode): string =>
  rules.map((item) => (isQueryGroup(item) ? `(${drawn(item)})` : item.id)).join(" ");

describe("Places in a query", () => {
  it("goes from top to bottom", () => {
    expect([...queryPlaces(query)].map(({ item, depth }) => `${item.id}${depth}`)).toEqual([
      ...["root0", "a1", "G1", "b2", "H2", "c3", "d2", "e1"],
    ]);
    expect(findInQuery(query, "d")).toMatchObject({ at: 2, depth: 2, parent: { id: "G" } });
    expect(findInQuery(query, "root")).toMatchObject({ parent: null });
    expect(findInQuery(query, "z")).toBeUndefined();
  });

  it("gives ids that are free", () => {
    const next = queryIds(group("root", rule("rule-3"), rule("rule-4")));
    expect([next(), next()]).toEqual(["rule-5", "rule-6"]);
    expect(queryIds(group("root", rule("rule-3")))()).toBe("rule-4");
  });
});

describe("Changes to a query", () => {
  it("adds at the end or at a place, and leaves the rest as it was", () => {
    const next = addToQuery(query, "H", rule("x"));
    expect(drawn(next)).toBe("a (b (c x) d) e");
    expect(next.rules[0]).toBe(query.rules[0]);
    expect(drawn(addToQuery(query, "root", rule("x"), 0))).toBe("x a (b (c) d) e");
    expect(addToQuery(query, "gone", rule("x"))).toBe(query);
  });

  it("removes a group with its last rule, but never the outermost", () => {
    expect(drawn(removeFromQuery(query, "c"))).toBe("a (b d) e");
    expect(drawn(removeFromQuery(query, "G"))).toBe("a e");
    expect(drawn(removeFromQuery(group("root", group("G", group("H", rule("c")))), "c"))).toBe("");
    expect(removeFromQuery(query, "root")).toBe(query);
    expect(removeFromQuery(query, "gone")).toBe(query);
  });

  it("replaces one item, or all of it", () => {
    expect(drawn(replaceInQuery(query, "H", rule("x")))).toBe("a (b x d) e");
    expect(drawn(replaceInQuery(query, "root", group("root")))).toBe("");
    expect(replaceInQuery(query, "gone", rule("x"))).toBe(query);
  });

  it("takes a rule through every place of the query, and back", () => {
    let now = group("root", rule("x"), rule("a"), group("G", rule("b"), group("H", rule("c"))));
    const ways: string[] = [];
    for (let step = 0; step < 7; step++) {
      const next = moveInQuery(now, "x", 1);
      if (next === now) break;
      now = next;
      ways.push(drawn(now));
    }
    expect(ways).toEqual([
      "a x (b (c))",
      "a (x b (c))",
      "a (b x (c))",
      "a (b (x c))",
      "a (b (c x))",
      "a (b (c) x)",
      "a (b (c)) x",
    ]);
    for (let step = 0; step < 7; step++) now = moveInQuery(now, "x", -1);
    expect(drawn(now)).toBe("x a (b (c))");
    expect(moveInQuery(now, "x", -1)).toBe(now);
  });

  it("moves a group past the others and out of its group, never into one", () => {
    expect(drawn(moveInQuery(query, "G", -1))).toBe("(b (c) d) a e");
    expect(drawn(moveInQuery(query, "H", -1))).toBe("a ((c) b d) e");
    const pair = group("root", group("G", rule("a")), group("H", rule("b")));
    expect(drawn(moveInQuery(pair, "G", 1))).toBe("(b) (a)");
    // The last one out leaves no empty group behind.
    expect(drawn(moveInQuery(pair, "a", 1))).toBe("a (b)");
    expect(moveInQuery(query, "root", 1)).toBe(query);
  });

  it("puts a rule into a group of the other word, and takes it out again", () => {
    const next = groupInQuery(query, "a");
    expect(drawn(next)).toBe("(a) (b (c) d) e");
    expect(next.rules[0]).toMatchObject({ combinator: "or" });
    expect(drawn(ungroupInQuery(next, next.rules[0]?.id ?? ""))).toBe(drawn(query));
    expect(drawn(ungroupInQuery(query, "G"))).toBe("a b (c) d e");
    expect(ungroupInQuery(query, "a")).toBe(query);
  });

  it("copies a whole group with ids of its own", () => {
    const next = copyInQuery(query, "G");
    const ids = [...queryPlaces(next)].map(({ item }) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(13);
    expect(findInQuery(next, "e")?.at).toBe(3);
    expect(next.rules[2]).toMatchObject({ combinator: "or", rules: [{ value: "b" }, {}, {}] });
  });
});

const name: QueryField = { id: "name", label: "Name", kind: "text" };
const total: QueryField = { id: "total", label: "Total", kind: "number" };
const orders: QueryField = { id: "orders", label: "Orders", kind: "number", operators: ["more"] };
const choice = (id: string, ...options: string[]): QueryField => ({
  ...{ id, label: id, kind: "choice" },
  options: options.map((value) => ({ value, label: value })),
});

describe("Another field, another operator", () => {
  const more = { id: "r", field: "total", operator: "more", value: 100 };

  it("begins with the usual operator", () => {
    expect(newQueryRule("r", name)).toEqual({ id: "r", field: "name", operator: "contains" });
    expect(newQueryRule("r", { ...name, operators: [] }).operator).toBe("is");
  });

  it("keeps the operator and the value that still fit", () => {
    expect(queryRuleWithField(more, orders, total)).toEqual({ ...more, field: "orders" });
    const least = { ...more, operator: "at-least" };
    expect(queryRuleWithField(least, orders, total)).toEqual({ ...more, field: "orders" });
    expect(queryRuleWithField(more, name, total)).toEqual({
      ...{ id: "r", field: "name", operator: "contains" },
    });
    const between = { ...more, operator: "between", value: [1, 2] };
    expect(queryRuleWithField(between, orders, total).value).toBe(1);
  });

  it("begins anew while nothing has been chosen but the field", () => {
    const fresh = { id: "r", field: "total", operator: "is" };
    expect(queryRuleWithField(fresh, name, total).operator).toBe("contains");
    expect(queryRuleWithField({ ...fresh, value: 5 }, name, total).operator).toBe("is");
    expect(queryRuleWithField({ ...fresh, operator: "empty" }, name, total).operator).toBe("empty");
  });

  it("keeps only options that the new field has", () => {
    const open = { id: "r", field: "a", operator: "is", value: ["open"] };
    const [a, b] = [choice("a", "open", "paid"), choice("b", "open")];
    expect(queryRuleWithField(open, b, a)).toEqual({ ...open, field: "b" });
    const both = { ...open, value: ["open", "paid"] };
    expect(queryRuleWithField(both, b, a)).not.toHaveProperty("value");
  });

  it("tries the value of a field that is gone", () => {
    const old = { ...more, field: "sum" };
    expect(queryRuleWithField(old, total)).toEqual(more);
    expect(queryRuleWithField({ ...old, value: "ada" }, total)).not.toHaveProperty("value");
  });

  it("turns a value into a range and back", () => {
    const range = queryRuleWithOperator(more, total, "between");
    expect(range).toEqual({ ...more, operator: "between", value: [100] });
    expect(queryRuleWithOperator({ ...range, value: [5, 9] }, total, "less").value).toBe(5);
    expect(queryRuleWithOperator({ ...range, value: [null, 9] }, total, "less")).toEqual({
      ...{ id: "r", field: "total", operator: "less" },
    });
  });

  it("drops the value where none is needed, or no other operator can read it", () => {
    expect(queryRuleWithOperator(more, total, "empty")).not.toHaveProperty("value");
    const last = { value: "last", label: "is in the last days", needsValue: true };
    const due: QueryField = {
      ...{ id: "due", label: "Due", kind: "date" },
      operators: ["is", last],
    };
    const lately = { id: "r", field: "due", operator: "last", value: 7 };
    expect(queryRuleWithOperator(lately, due, "is")).not.toHaveProperty("value");
    const day = { ...lately, operator: "is", value: "2026-12-24" };
    expect(queryRuleWithOperator(day, due, "last")).not.toHaveProperty("value");
  });
});
