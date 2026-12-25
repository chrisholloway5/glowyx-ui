import { expect, it } from "vitest";
import { workThrough } from "./queue.ts";

const items = ["a", "b", "c", "d", "e"].map((id) => ({ id }));

it("does each once, some at a time", async () => {
  let [now, most] = [0, 0];
  const begun: string[] = [];
  const { done, failed } = await workThrough(
    items,
    async ({ id }) => {
      begun.push(id);
      most = Math.max(most, ++now);
      await new Promise((resolve) => setTimeout(resolve, 5));
      now--;
    },
    { atOnce: 2 },
  );
  expect([begun, done.sort(), failed]).toEqual([["a", "b", "c", "d", "e"], begun, []]);
  expect(most).toBe(2);
});

it("tries what failed once more, alone and at the end, and names what fails again", async () => {
  const begun: string[] = [];
  let now = 0;
  const { done, failed } = await workThrough(
    items,
    async ({ id }) => {
      const again = begun.includes(id);
      begun.push(id);
      if (again) expect(now, "beside it").toBe(0);
      now++;
      await new Promise((resolve) => setTimeout(resolve, 5));
      now--;
      if (id === "b" || (id === "c" && !again)) throw new Error("too slow\n    at a line");
    },
    { atOnce: 3 },
  );
  expect(begun).toEqual(["a", "b", "c", "d", "e", "b", "c"]);
  expect(done.sort()).toEqual(["a", "c", "d", "e"]);
  expect(failed).toEqual(["b: too slow"]);
});

it("begins nothing once it is late, and still says what failed before", async () => {
  let begun = 0;
  const { done, failed } = await workThrough(
    items,
    async ({ id }) => {
      begun++;
      if (id === "a") throw new Error("no");
    },
    { atOnce: 1, late: () => begun === 3 },
  );
  expect([begun, done, failed]).toEqual([3, ["b", "c"], ["a: no"]]);
});
