import { expect, it } from "vitest";
import { asideOf } from "./kept.ts";
import { forEach } from "./pool.ts";

// The first check on a new computer broke: two threads wrote the same file aside, and one of them took it away.
it("has a place of its own for each thread that writes a file aside", async () => {
  const files = Array.from({ length: 96 }, () => "lucide.json");
  const places = await forEach(new URL("./kept.ts", import.meta.url), asideOf, files, "", {
    threads: 4,
  });
  expect(new Set(places).size).toBe(4);
});
