import { describe, expect, it } from "vitest";
import {
  changeScope,
  differsBelow,
  inScope,
  nameScope,
  type Scope,
  tidyScope,
} from "./scope-picker-rules.js";

describe("scope picker rules", () => {
  const except: Scope = {
    include: [
      { id: "a", below: true },
      { id: "c", below: false },
      { id: "only", below: false },
    ],
    except: [
      { id: "b", below: true },
      { id: "only", below: true },
      { id: "not", below: false },
    ],
  };
  it.each([
    [["a"], true],
    [["a", "x"], true],
    [["a", "b"], false],
    [["a", "b", "y"], false],
    [["a", "b", "c"], true],
    [["a", "b", "c", "d"], false],
    [["z"], false],
    // The unit itself, without what is below it, in a larger one that is in or out.
    [["a", "only"], true],
    [["a", "only", "x"], false],
    [["a", "not"], false],
    [["a", "not", "x"], true],
  ])("inScope %j is %s", (path, is) => {
    expect(inScope(except, path)).toBe(is);
  });

  it("says whether something further down differs", () => {
    type Unit = { id: string; units?: Unit[] };
    const top: Unit = { id: "a", units: [{ id: "x", units: [{ id: "y" }] }, { id: "z" }] };
    const differs = (scope: Scope, node = top, path = ["a"]) =>
      differsBelow(
        scope,
        path,
        inScope(scope, path),
        node,
        (unit) => unit.id,
        (unit) => unit.units,
      );
    const all = { id: "a", below: true };
    expect(differs({ include: [all], except: [] })).toBe(false);
    expect(differs({ include: [all], except: [{ id: "y", below: true }] })).toBe(true);
    expect(differs({ include: [{ id: "y", below: true }], except: [] })).toBe(true);
    expect(differs({ include: [{ id: "z", below: false }], except: [] })).toBe(true);
    // Not what is beside it, and nothing where nothing is below.
    expect(
      differs({ include: [{ id: "z", below: true }], except: [] }, top.units?.[0], ["a", "x"]),
    ).toBe(false);
    expect(differs({ include: [], except: [] }, { id: "z" }, ["a", "z"])).toBe(false);
  });

  it("takes out what another entry covers", () => {
    const paths: Record<string, string[]> = { a: ["a"], x: ["a", "x"] };
    const scope = {
      include: [
        { id: "a", below: true },
        { id: "x", below: true },
      ],
      except: [],
    };
    expect(tidyScope(scope, (id) => paths[id]).include).toEqual([{ id: "a", below: true }]);
  });

  it("keeps what still says something, and what it can't place", () => {
    const paths: Record<string, string[]> = { a: ["a"], x: ["a", "x"], y: ["a", "y"] };
    const scope: Scope = {
      include: [
        { id: "a", below: true },
        { id: "x", below: false },
        { id: "gone", below: true },
      ],
      except: [
        { id: "x", below: true },
        { id: "y", below: true },
      ],
    };
    expect(tidyScope(scope, (id) => paths[id])).toEqual(scope);
    // Nothing is left out where nothing is in.
    expect(tidyScope({ include: [], except: scope.except }, (id) => paths[id]).except).toEqual([]);
  });

  const all: Scope = { include: [{ id: "a", below: true }], except: [] };
  it.each([
    ["all", { include: [], except: [] }, { include: [{ id: "x", below: true }], except: [] }],
    ["only", { include: [], except: [] }, { include: [{ id: "x", below: false }], except: [] }],
    ["out", { include: [], except: [] }, { include: [], except: [] }],
    ["all", all, all],
    ["out", all, { ...all, except: [{ id: "x", below: true }] }],
    [
      "only",
      all,
      { include: [...all.include, { id: "x", below: false }], except: [{ id: "x", below: true }] },
    ],
  ] as const)("takes %s of a unit", (wanted, scope, next) => {
    expect(changeScope(scope, ["a", "x"], ["x", "y"], wanted)).toEqual(next);
    // What was said of the unit and what is below it before doesn't count any more.
    const said: Scope = {
      include: [...scope.include, { id: "y", below: false }],
      except: [...scope.except, { id: "x", below: true }],
    };
    expect(changeScope(said, ["a", "x"], ["x", "y"], wanted)).toEqual(next);
  });

  it("names a unit alone in a larger one by what is left out", () => {
    const only = changeScope(all, ["a", "x"], ["x"], "only");
    const names = nameScope(
      { ...only, except: [...only.except, { id: "y", below: true }] },
      (id) => id.toUpperCase(),
      (name) => `below ${name}`,
    );
    expect(names).toEqual([
      [{ name: "A", below: true }],
      [
        { name: "below X", below: true },
        { name: "Y", below: true },
      ],
    ]);
    const alone: Scope = { include: [{ id: "x", below: false }], except: [] };
    expect(nameScope(alone, String, String)[0]).toEqual([{ name: "x", below: false }]);
  });
});
