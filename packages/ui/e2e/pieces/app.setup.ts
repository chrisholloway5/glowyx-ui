import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { checkReact } from "../react.ts";
import { appDir, buildApp } from "./build.ts";

// The projects that show pieces depend on this one, so the app is built once for each run.
test("build the pieces' app", async () => {
  test.setTimeout(300_000);
  await buildApp();
  const assets = join(appDir, "assets");
  const scripts = readdirSync(assets).filter((name) => name.endsWith(".js"));
  checkReact(scripts.map((name) => readFileSync(join(assets, name), "utf8")).join("\n"));
});
